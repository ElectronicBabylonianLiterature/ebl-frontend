import {
  photo,
  largePhoto,
} from 'fragmentarium/ui/image-annotation/annotation.testSupport'
import { annotationPhoto } from 'fragmentarium/ui/image-annotation/annotationPhoto'

const { original, display, tiles } = largePhoto.representations
it.each([
  { original: { ...original, annotationReady: false } },
  { original: { ...original, revision: undefined } },
  { display: undefined },
  { display: { ...display, width: 9000 } },
  { tiles: undefined },
  { tiles: { ...tiles, revision: 'stale' } },
  { display: { ...display, width: 999 } },
])('blocks unavailable or inconsistent photographs %#', (fields) => {
  expect(
    annotationPhoto('K.1', {
      ...largePhoto,
      representations: { ...largePhoto.representations, ...fields },
    } as typeof photo),
  ).toBeUndefined()
})

it('accepts upright display axes when EXIF rotates the encoded original', () => {
  expect(
    annotationPhoto('K.1', {
      ...photo,
      representations: {
        ...photo.representations,
        display: { ...photo.representations.display!, width: 400, height: 600 },
      },
    }),
  ).toBeDefined()
  expect(annotationPhoto('K.1', largePhoto)?.binding).toEqual({
    fragmentNumber: 'K.1',
    mediaId: largePhoto.id,
    revision: 'one',
  })
})
