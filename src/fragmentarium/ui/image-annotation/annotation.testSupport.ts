import type { MediaResource } from 'fragmentarium/domain/media'
import { fireEvent, screen } from '@testing-library/react'
import { mediaFixture } from 'fragmentarium/ui/images/gallery.testSupport'

export const photo = mediaFixture({
  id: 'photo',
  representations: {
    original: {
      mimeType: 'image/jpeg',
      width: 1200,
      height: 800,
      url: '/file',
      revision: 'one',
      annotationReady: true,
    },
    display: {
      mimeType: 'image/jpeg',
      width: 600,
      height: 400,
      url: '/display',
    },
    thumbnails: {},
  },
})
export const largePhoto: MediaResource = {
  ...photo,
  representations: {
    ...photo.representations,
    original: { ...photo.representations.original, width: 12000, height: 8000 },
    tiles: {
      revision: 'one',
      tileSize: 512,
      maxDivisor: 2,
      width: 12000,
      height: 8000,
    },
  },
}
export function imageSize(image: HTMLElement, width = 600, height = 400): void {
  Object.defineProperties(image, {
    naturalWidth: { value: width, configurable: true },
    naturalHeight: { value: height, configurable: true },
  })
}

export async function loadPreview(): Promise<HTMLElement> {
  const image = await screen.findByRole('img', { name: 'K.1' })
  expect(image).toHaveAttribute('width', '600')
  expect(image).toHaveAttribute('loading', 'eager')
  imageSize(image)
  fireEvent.load(image)
  return image
}

export async function loadEditablePreview(): Promise<HTMLElement> {
  const image = await loadPreview()
  await screen.findByText('Save')
  return image
}
