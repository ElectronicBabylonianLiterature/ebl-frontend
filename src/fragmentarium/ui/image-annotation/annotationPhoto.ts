import type { AnnotationBinding } from 'fragmentarium/domain/annotation'
import {
  canPreviewOriginalInline,
  MediaResource,
  MediaTileSet,
  RasterMediaRepresentation,
  uprightSize,
  OriginalMediaMimeType,
} from 'fragmentarium/domain/media'

export interface AnnotationPhoto {
  binding: AnnotationBinding
  display: Required<RasterMediaRepresentation>
  original: { width: number; height: number; mimeType: OriginalMediaMimeType }
  tiles?: MediaTileSet
}

function validDisplay(
  display: RasterMediaRepresentation | undefined,
): display is Required<RasterMediaRepresentation> {
  if (!display?.width || !display.height) return false
  return Math.max(display.width, display.height) <= 5120
}

export function annotationPhoto(
  fragmentNumber: string,
  media: MediaResource,
): AnnotationPhoto | undefined {
  const { original, display, tiles } = media.representations
  const { width, height, revision } = original
  if (
    media.type !== 'PHOTO' ||
    !original.annotationReady ||
    !validDisplay(display)
  )
    return
  if (!revision || !width || !height) return
  if (tiles ? tiles.revision !== revision : !canPreviewOriginalInline(original))
    return
  const { width: w, height: h } = display
  const matches = (x: number, y: number) =>
    Math.abs(w * y - h * x) <= 2 * Math.max(x, y)
  if (
    tiles
      ? !matches(tiles.width, tiles.height)
      : !(matches(width, height) || matches(height, width))
  )
    return
  return {
    binding: { fragmentNumber, mediaId: media.id, revision },
    display: { ...display, width: w, height: h },
    original: {
      ...uprightSize(width, height, display),
      mimeType: original.mimeType,
    },
    tiles,
  }
}
