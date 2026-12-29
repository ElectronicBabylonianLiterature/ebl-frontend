import React from 'react'
import { render, screen } from '@testing-library/react'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import ApiMediaBinaryLoader from 'fragmentarium/infrastructure/ApiMediaBinaryLoader'
import type { ThumbnailSize } from 'fragmentarium/domain/media'
import { fragmentMediaThumbnailUrl } from 'fragmentarium/infrastructure/mediaUrls'
import { normalizeMediaSummary } from 'fragmentarium/infrastructure/mediaSummaryMapper'
import MediaSummaryThumbnail from 'fragmentarium/ui/images/MediaSummaryThumbnail'
import {
  galleryServices,
  imageBlob,
  mediaId,
} from 'fragmentarium/ui/images/gallery.testSupport'
import { fragmentFactory } from 'test-support/fragment-fixtures'

const primaryId = '550e8400-e29b-41d4-a716-446655440002'
const serializedUrl =
  '/media/550e8400-e29b-41d4-a716-446655440000/thumbnail/small?fragment=A%2FB.1'

function renderThumbnail(
  number: string,
  url: string,
): { binaryLoader: ApiMediaBinaryLoader; fetchBlob: jest.Mock } {
  const fetchBlob = jest.fn().mockResolvedValue(imageBlob)
  const binaryLoader = new ApiMediaBinaryLoader({ fetchBlob })
  const services = { ...galleryServices([]), binaryLoader }
  jest.spyOn(binaryLoader, 'fetch')
  const mediaSummary = normalizeMediaSummary({
    count: 2,
    types: ['PHOTO'],
    primary: { id: primaryId, type: 'PHOTO' },
    thumbnailMediaId: mediaId,
    thumbnail: { url, mimeType: 'image/jpeg', width: 240, height: 180 },
  })
  expect(mediaSummary?.fallbackThumbnail?.thumbnail.url).toBe(url)
  const fragment = fragmentFactory.build({
    number,
    mediaSummary: mediaSummary ?? undefined,
  })
  render(
    <MediaGalleryContext.Provider value={services}>
      <MediaSummaryThumbnail fragment={fragment} />
    </MediaGalleryContext.Provider>,
  )
  return { binaryLoader, fetchBlob }
}

test.each([
  ['A/B.1', serializedUrl],
  [
    'A? 1.1',
    '/media/550e8400-e29b-41d4-a716-446655440000/thumbnail/small?fragment=A%3F%201.1',
  ],
])('requests the exact API thumbnail URL for %s', async (number, url) => {
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:thumbnail')
  const { fetchBlob } = renderThumbnail(number, url)
  expect(await screen.findByAltText(`Preview of ${number}`)).toBeVisible()
  expect(fetchBlob).toHaveBeenCalledTimes(1)
  expect(fetchBlob).toHaveBeenCalledWith(url, false, expect.any(AbortSignal))
})

test.each([
  ['primary instead of source', serializedUrl.replace(mediaId, primaryId)],
  ['another fragment', serializedUrl.replace('B.1', 'B.2')],
  ['noncanonical escaping', serializedUrl.replaceAll('%2F', '%2f')],
])('rejects a fallback URL with %s before loading', (_, url) => {
  const { binaryLoader } = renderThumbnail('A/B.1', url)
  expect(binaryLoader.fetch).not.toHaveBeenCalled()
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
})

test.each([
  [primaryId, 'small'],
  [mediaId, 'medium'],
] as const)(
  'replaces a loaded thumbnail when its media ID or size changes to %s, %s',
  async (nextId, nextSize): Promise<void> => {
    const services = galleryServices()
    const createUrl = jest
      .spyOn(URL, 'createObjectURL')
      .mockReturnValueOnce('blob:first')
      .mockReturnValueOnce('blob:replacement')
      .mockReturnValueOnce('blob:reloaded')
    const revokeUrl = jest.spyOn(URL, 'revokeObjectURL')
    const view = (id: string, size: ThumbnailSize): JSX.Element => {
      const fragment = fragmentFactory.build({
        number: 'K.1',
        mediaSummary: {
          count: 1,
          types: ['PHOTO'],
          primary: {
            id,
            type: 'PHOTO',
            thumbnail: {
              url: fragmentMediaThumbnailUrl('K.1', id, size),
              mimeType: 'image/jpeg',
            },
          },
        },
      })
      return (
        <MediaGalleryContext.Provider value={services}>
          <MediaSummaryThumbnail fragment={fragment} />
        </MediaGalleryContext.Provider>
      )
    }

    const { rerender } = render(view(mediaId, 'small'))
    expect(await screen.findByRole('img')).toHaveAttribute('src', 'blob:first')
    rerender(view(mediaId, 'small'))
    expect(services.binaryLoader.fetch).toHaveBeenCalledTimes(1)

    rerender(view(nextId, nextSize))
    expect(revokeUrl).toHaveBeenCalledWith('blob:first')
    expect(services.binaryLoader.fetch).toHaveBeenLastCalledWith(
      { fragmentNumber: 'K.1', mediaId: nextId, representation: nextSize },
      expect.any(AbortSignal),
    )
    expect(await screen.findByRole('img')).toHaveAttribute(
      'src',
      'blob:replacement',
    )

    rerender(view(mediaId, 'small'))
    expect(revokeUrl).toHaveBeenCalledWith('blob:replacement')
    expect(await screen.findByRole('img')).toHaveAttribute(
      'src',
      'blob:reloaded',
    )
    expect(services.binaryLoader.fetch).toHaveBeenCalledTimes(3)
    expect(createUrl).toHaveBeenCalledTimes(3)
  },
)
