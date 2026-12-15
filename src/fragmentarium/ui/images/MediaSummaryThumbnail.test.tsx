import React from 'react'
import { act, render, screen } from '@testing-library/react'
import { ApiError } from 'http/ApiClient'
import ApiMediaBinaryLoader from 'fragmentarium/infrastructure/ApiMediaBinaryLoader'
import { fragmentMediaThumbnailUrl } from 'fragmentarium/infrastructure/mediaUrls'
import MediaSummaryThumbnail from 'fragmentarium/ui/images/MediaSummaryThumbnail'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import {
  galleryServices,
  mediaFixture,
  mediaId,
} from 'fragmentarium/ui/images/gallery.testSupport'

beforeEach(() =>
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:summary'),
)

function fragmentWithPreview() {
  const media = mediaFixture()
  return fragmentFactory.build({
    number: 'K.1',
    hasPhoto: false,
    mediaSummary: {
      count: 1,
      types: ['PHOTO'],
      primary: {
        id: media.id,
        type: media.type,
        thumbnail: media.representations.thumbnails.small,
      },
    },
  })
}

test('loads summary previews with fragment-scoped credentials', async () => {
  const services = galleryServices()
  render(
    <MediaGalleryContext.Provider value={services}>
      <MediaSummaryThumbnail
        fragment={fragmentWithPreview()}
        fallback={<span>Legacy</span>}
      />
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

test('keeps the legacy thumbnail when gallery integration is disabled', () => {
  render(
    <MediaSummaryThumbnail
      fragment={fragmentWithPreview()}
      fallback={<span>Legacy</span>}
    />,
  )
  expect(screen.getByText('Legacy')).toBeVisible()
})

test('ignores unscoped response URLs and keeps the legacy fallback', () => {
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
      <MediaSummaryThumbnail
        fragment={changed}
        fallback={<span>Legacy</span>}
      />
    </MediaGalleryContext.Provider>,
  )
  expect(screen.getByText('Legacy')).toBeVisible()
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
        <MediaSummaryThumbnail fragment={fragment} fallback={null} />
      </MediaGalleryContext.Provider>,
    )

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
  },
)

test('uses a legacy fallback when a new-media thumbnail returns 404', async () => {
  const services = galleryServices()
  services.binaryLoader.fetch.mockRejectedValue(
    new ApiError('Preview not found', {}, 404),
  )
  render(
    <MediaGalleryContext.Provider value={services}>
      <MediaSummaryThumbnail
        fragment={fragmentWithPreview()}
        fallback={<span>Legacy thumbnail</span>}
      />
    </MediaGalleryContext.Provider>,
  )
  expect(await screen.findByText('Legacy thumbnail')).toBeVisible()
})

test('does not fall back after denied preview access', async () => {
  const services = galleryServices()
  services.binaryLoader.fetch.mockRejectedValue(new Error('Forbidden'))
  render(
    <MediaGalleryContext.Provider value={services}>
      <MediaSummaryThumbnail
        fragment={fragmentWithPreview()}
        fallback={<span>Legacy</span>}
        linked={false}
      />
    </MediaGalleryContext.Provider>,
  )
  await act(async () => undefined)
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(screen.queryByText('Legacy')).not.toBeInTheDocument()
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
      <MediaSummaryThumbnail fragment={fragmentWithPreview()} fallback={null} />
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
      <MediaSummaryThumbnail fragment={fragmentWithPreview()} fallback={null} />
    </MediaGalleryContext.Provider>,
  )
  const signal = services.binaryLoader.fetch.mock.calls[0][1]
  unmount()
  expect(signal?.aborted).toBe(true)
  await act(async () => resolve(new Blob(['image'], { type: 'image/jpeg' })))
  expect(URL.createObjectURL).not.toHaveBeenCalled()
})
