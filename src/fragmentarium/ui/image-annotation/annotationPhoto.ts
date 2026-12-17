import type { AnnotationBinding } from 'fragmentarium/domain/annotation'
import {
  canPreviewOriginalInline,
  MediaResource,
  MediaTileSet,
  RasterMediaRepresentation,
} from 'fragmentarium/domain/media'

export interface AnnotationPhoto {
  binding: AnnotationBinding
  display: Required<RasterMediaRepresentation>
  tiles?: MediaTileSet
}

// Displays and tiles are upright. Original metadata can still describe
// encoded axes, so allow EXIF rotation and a pixel of preview rounding.
export function annotationPhoto(
  fragmentNumber: string,
  media: MediaResource,
): AnnotationPhoto | undefined {
  const { original, display, tiles } = media.representations
  const { width, height, revision } = original
  if (
    media.type !== 'PHOTO' ||
    !original.annotationReady ||
    !revision ||
    !width ||
    !height ||
    !display?.width ||
    !display.height ||
    Math.max(display.width, display.height) > 5120 ||
    (!tiles && !canPreviewOriginalInline(original)) ||
    (tiles && tiles.revision !== revision)
  )
    return
  const { width: w, height: h } = display
  const matches = (x: number, y: number) =>
    Math.abs(w * y - h * x) <= Math.max(x, y)
  if (
    tiles
      ? !matches(tiles.width, tiles.height)
      : !(matches(width, height) || matches(height, width))
  )
    return
  return {
    binding: { fragmentNumber, mediaId: media.id, revision },
    display: { ...display, width: w, height: h },
    tiles,
  }
}
