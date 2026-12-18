import React from 'react'
import ResizeObserver from 'resize-observer-polyfill'
import { MemoryRouter } from 'react-router-dom'
import Images from 'fragmentarium/ui/images/Images'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import {
  galleryServices,
  imageBlob,
} from 'fragmentarium/ui/images/gallery.testSupport'

global.ResizeObserver = ResizeObserver
export const fragmentService = {
  findPhoto: jest.fn().mockResolvedValue(imageBlob),
  findFolio: jest.fn(),
  folioPager: jest.fn(),
}

beforeEach(() => {
  fragmentService.findPhoto.mockResolvedValue(imageBlob)
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:image')
  jest.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
})

export function galleryElement(
  fragment = fragmentFactory.build({
    number: 'K.1',
    hasPhoto: true,
    mediaSummary: { count: 1, types: ['PHOTO'] },
  }),
  services: ReturnType<typeof galleryServices> | null = galleryServices(),
): JSX.Element {
  return (
    <MemoryRouter>
      <MediaGalleryContext.Provider value={services}>
        <Images
          fragment={fragment}
          fragmentService={fragmentService}
          tab={null}
          activeFolio={null}
        />
      </MediaGalleryContext.Provider>
    </MemoryRouter>
  )
}
