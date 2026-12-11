import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { ApiError } from 'http/ApiClient'
import FragmentCardThumbnail from 'fragmentarium/ui/search/FragmentCardThumbnail'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import {
  galleryServices,
  imageBlob,
  mediaFixture,
} from 'fragmentarium/ui/images/gallery.testSupport'

beforeEach(() =>
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:card'),
)

test('keeps a legacy-only search image when the media gallery is enabled', async () => {
  const services = galleryServices()
  render(
    <MediaGalleryContext.Provider value={services}>
      <FragmentCardThumbnail
        fragment={fragmentFactory.build({ number: 'K.1', hasPhoto: true })}
        fragmentService={{
          findThumbnail: jest.fn().mockResolvedValue({ blob: imageBlob }),
        }}
        queryItem={{ museumNumber: 'K.1', matchingLines: [], matchCount: 0 }}
        linked={false}
      />
    </MediaGalleryContext.Provider>,
  )
  expect(await screen.findByAltText('Preview of K.1')).toBeVisible()
  expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
})

test('uses scoped gallery thumbnails for new-only search results', async () => {
  const media = mediaFixture({ type: 'COPY' })
  const services = galleryServices([media])
  const fragment = fragmentFactory.build({
    number: 'K.1',
    hasPhoto: false,
    mediaSummary: {
      count: 1,
      types: ['COPY'],
      primary: {
        id: media.id,
        type: 'COPY',
        thumbnail: media.representations.thumbnails.small,
      },
    },
  })
  render(
    <MediaGalleryContext.Provider value={services}>
      <FragmentCardThumbnail
        fragment={fragment}
        fragmentService={{ findThumbnail: jest.fn() }}
        queryItem={{ museumNumber: 'K.1', matchingLines: [], matchCount: 0 }}
      />
    </MediaGalleryContext.Provider>,
  )
  expect(await screen.findByAltText('Preview of K.1')).toBeVisible()
  expect(services.binaryLoader.fetch).toHaveBeenCalledTimes(1)
})

test('falls back to the known legacy thumbnail when the media preview is missing', async () => {
  const media = mediaFixture()
  const services = galleryServices([media])
  services.binaryLoader.fetch.mockRejectedValue(
    new ApiError('Missing new thumbnail', {}, 404),
  )
  const fragment = fragmentFactory.build({
    number: 'K.1',
    hasPhoto: true,
    mediaSummary: {
      count: 1,
      types: ['PHOTO'],
      primary: {
        id: media.id,
        type: 'PHOTO',
        thumbnail: media.representations.thumbnails.small,
      },
    },
  })
  render(
    <MediaGalleryContext.Provider value={services}>
      <FragmentCardThumbnail
        fragment={fragment}
        fragmentService={{ findThumbnail: jest.fn() }}
        queryItem={{
          museumNumber: 'K.1',
          matchingLines: [],
          matchCount: 0,
          thumbnailPath: '/fragments/K.1/thumbnail/small',
        }}
      />
    </MediaGalleryContext.Provider>,
  )
  await waitFor(() =>
    expect(services.binaryLoader.fetch).toHaveBeenCalledTimes(1),
  )
  expect(await screen.findByAltText('Preview of K.1')).toBeVisible()
})
