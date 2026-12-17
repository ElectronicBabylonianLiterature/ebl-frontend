import type { MediaResource } from 'fragmentarium/domain/media'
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
