import React from 'react'
import { act, render, screen } from '@testing-library/react'
import { ApiError } from 'http/ApiClient'
import type { Fragment } from 'fragmentarium/domain/fragment'
import ApiMediaBinaryLoader from 'fragmentarium/infrastructure/ApiMediaBinaryLoader'
import { fragmentMediaThumbnailUrl } from 'fragmentarium/infrastructure/mediaUrls'
import MediaSummaryThumbnail from 'fragmentarium/ui/images/MediaSummaryThumbnail'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import {
  galleryServices,
  mediaId,
} from 'fragmentarium/ui/images/gallery.testSupport'

beforeEach(() =>
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:summary'),
)

function fragmentWithPreview(number = 'K.1'): Fragment {
  return fragmentFactory.build({
    number,
    hasPhoto: false,
    mediaSummary: {
      count: 1,
      types: ['PHOTO'],
      primary: {
        id: mediaId,
        type: 'PHOTO',
        thumbnail: {
          url: fragmentMediaThumbnailUrl(number, mediaId, 'small'),
          mimeType: 'image/jpeg',
        },
      },
    },
  })
}

function renderPendingPreview(): {
  signal: AbortSignal
  deny: () => Promise<void>
  reload: (number: string) => AbortSignal
} {
  const services = galleryServices()
  let reject!: (error: Error) => void
  const pending = new Promise<Blob>((_resolve, rejectPreview) => {
    reject = rejectPreview
  })
  services.binaryLoader.fetch.mockReturnValueOnce(pending)
  const view = (number: string, value = services): JSX.Element => (
    <MediaGalleryContext.Provider value={value}>
      <MediaSummaryThumbnail fragment={fragmentWithPreview(number)} />
    </MediaGalleryContext.Provider>
  )
  const { rerender } = render(view('K.1'))
  const signal: AbortSignal = services.binaryLoader.fetch.mock.calls[0][1]
  expect(signal).toBeInstanceOf(AbortSignal)
  expect(signal.aborted).toBe(false)
  return {
    signal,
    deny: async (): Promise<void> => {
      const error = new ApiError('Forbidden', {}, 403)
      await act(async () => {
        reject(error)
        await expect(pending).rejects.toBe(error)
      })
    },
    reload: (number: string): AbortSignal => {
      rerender(view(number, number === 'K.1' ? { ...services } : services))
      expect(services.binaryLoader.fetch).toHaveBeenNthCalledWith(
        2,
        { fragmentNumber: number, mediaId, representation: 'small' },
        expect.any(AbortSignal),
      )
      return services.binaryLoader.fetch.mock.calls[1][1]
    },
  }
}

test('omits the thumbnail when the current request returns 403', async () => {
  const { signal, deny } = renderPendingPreview()
  await deny()
  expect(signal.aborted).toBe(false)
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
  expect(URL.createObjectURL).not.toHaveBeenCalled()
})

test.each(['K.2', 'K.1'])(
  'keeps the new preview of %s when the first K.1 request rejects late',
  async (number: string): Promise<void> => {
    const { signal, deny, reload } = renderPendingPreview()
    const nextSignal = reload(number)
    expect(signal.aborted).toBe(true)
    const preview = await screen.findByAltText(`Preview of ${number}`)
    await deny()
    expect(nextSignal.aborted).toBe(false)
    expect(screen.getByRole('img')).toBe(preview)
    expect(preview).toHaveAttribute('src', 'blob:summary')
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
  },
)

test('loads summary previews with fragment-scoped credentials', async () => {
  const services = galleryServices()
  render(
    <MediaGalleryContext.Provider value={services}>
      <MediaSummaryThumbnail fragment={fragmentWithPreview()} />
    </MediaGalleryContext.Provider>,
  )
  expect(await screen.findByAltText('Preview of K.1')).toHaveAttribute(
    'src',
    'blob:summary',
  )
  expect(screen.queryByText('Legacy')).not.toBeInTheDocument()
  expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
    expect.objectContaining({ fragmentNumber: 'K.1', representation: 'small' }),
    expect.any(AbortSignal),
  )
})

test('omits the thumbnail when gallery integration is disabled', () => {
  render(<MediaSummaryThumbnail fragment={fragmentWithPreview()} />)
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
})

test('ignores unscoped response URLs without a fallback', () => {
  const services = galleryServices()
  const fragment = fragmentWithPreview()
  const changed = fragmentFactory.build({
    ...fragment,
    mediaSummary: {
      count: 1,
      types: ['PHOTO'],
      primary: {
        id: 'other',
        type: 'PHOTO',
        thumbnail: { url: '/unrelated', mimeType: 'image/jpeg' },
      },
    },
  })
  render(
    <MediaGalleryContext.Provider value={services}>
      <MediaSummaryThumbnail fragment={changed} />
    </MediaGalleryContext.Provider>,
  )
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
})

test.each(['/unrelated', fragmentMediaThumbnailUrl('K.2', mediaId, 'small')])(
  'ignores a primary thumbnail outside the fragment scope %s',
  (url) => {
    const services = galleryServices()
    const fragment = fragmentFactory.build({
      number: 'K.1',
      mediaSummary: {
        count: 1,
        types: ['PHOTO'],
        primary: {
          id: mediaId,
          type: 'PHOTO',
          thumbnail: { url, mimeType: 'image/jpeg' },
        },
      },
    })

    render(
      <MediaGalleryContext.Provider value={services}>
        <MediaSummaryThumbnail fragment={fragment} />
      </MediaGalleryContext.Provider>,
    )

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
  },
)

test('omits the image when a new-media thumbnail returns 404', async () => {
  const services = galleryServices()
  services.binaryLoader.fetch.mockRejectedValue(
    new ApiError('Preview not found', {}, 404),
  )
  render(
    <MediaGalleryContext.Provider value={services}>
      <MediaSummaryThumbnail fragment={fragmentWithPreview()} />
    </MediaGalleryContext.Provider>,
  )
  await act(async () => undefined)
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
})

test('revokes a loaded preview when the next session is denied access', async () => {
  const services = galleryServices()
  const revoke = jest.spyOn(URL, 'revokeObjectURL')
  const view = (sessionKey: string): JSX.Element => (
    <MediaGalleryContext.Provider value={{ ...services, sessionKey }}>
      <MediaSummaryThumbnail fragment={fragmentWithPreview()} />
    </MediaGalleryContext.Provider>
  )
  const { rerender } = render(view('user-a'))
  expect(await screen.findByRole('img')).toBeVisible()
  services.binaryLoader.fetch.mockRejectedValue(
    new ApiError('Forbidden', {}, 403),
  )
  rerender(view('user-b'))
  expect(revoke).toHaveBeenCalledWith('blob:summary')
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
  await act(async () => undefined)
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
})

test('rejects non-raster thumbnail bytes', async () => {
  const services = galleryServices()
  const binaryLoader = new ApiMediaBinaryLoader({
    fetchBlob: jest
      .fn()
      .mockResolvedValue(new Blob(['<svg/>'], { type: 'image/svg+xml' })),
  })
  render(
    <MediaGalleryContext.Provider value={{ ...services, binaryLoader }}>
      <MediaSummaryThumbnail fragment={fragmentWithPreview()} />
    </MediaGalleryContext.Provider>,
  )
  await act(async () => undefined)
  expect(URL.createObjectURL).not.toHaveBeenCalled()
})

test('discards a pending thumbnail after leaving the page', async () => {
  const services = galleryServices()
  let resolve: (image: Blob) => void = () => undefined
  services.binaryLoader.fetch.mockReturnValue(
    new Promise<Blob>((resolver) => {
      resolve = resolver
    }),
  )
  const { unmount } = render(
    <MediaGalleryContext.Provider value={services}>
      <MediaSummaryThumbnail fragment={fragmentWithPreview()} />
    </MediaGalleryContext.Provider>,
  )
  const signal = services.binaryLoader.fetch.mock.calls[0][1]
  unmount()
  expect(signal?.aborted).toBe(true)
  await act(async () => resolve(new Blob(['image'], { type: 'image/jpeg' })))
  expect(URL.createObjectURL).not.toHaveBeenCalled()
})
