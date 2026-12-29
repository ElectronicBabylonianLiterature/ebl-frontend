import {
  MediaRepresentations,
  MediaType,
  MediaTileSet,
  OriginalMediaRepresentation,
  RasterMediaRepresentation,
  ThumbnailSize,
  ThumbnailSizes,
  isOriginalMediaMimeType,
  isRasterMediaMimeType,
  isSvgAllowedAsOriginal,
  isSvgMediaMimeType,
} from 'fragmentarium/domain/media'
import {
  MediaRepresentationDto,
  MediaRepresentationsDto,
  ThumbnailDtoMap,
} from 'fragmentarium/infrastructure/mediaDtos'
import {
  isRecord,
  normalizeNonEmptyString,
  normalizePositiveInteger,
  normalizeRelativeMediaUrl,
} from 'fragmentarium/infrastructure/mediaMapperValidation'

interface RepresentationFields {
  readonly url: string
  readonly mimeType: string
  readonly width?: number
  readonly height?: number
}

function normalizeRepresentationFields(
  representation: unknown,
): RepresentationFields | undefined {
  if (!isRecord(representation)) {
    return undefined
  }

  const { url, mimeType, width, height } =
    representation as MediaRepresentationDto
  const normalizedUrl = normalizeRelativeMediaUrl(url)
  const normalizedMimeType = normalizeNonEmptyString(mimeType)?.toLowerCase()

  if (!normalizedUrl || !normalizedMimeType) {
    return undefined
  }

  const normalizedWidth = normalizePositiveInteger(width)
  const normalizedHeight = normalizePositiveInteger(height)

  return {
    url: normalizedUrl,
    mimeType: normalizedMimeType,
    ...(normalizedWidth ? { width: normalizedWidth } : {}),
    ...(normalizedHeight ? { height: normalizedHeight } : {}),
  }
}

export function normalizeRasterRepresentation(
  representation: unknown,
): RasterMediaRepresentation | undefined {
  const fields = normalizeRepresentationFields(representation)
  if (!fields) {
    return undefined
  }

  const { mimeType, ...rest } = fields
  return isRasterMediaMimeType(mimeType) ? { ...rest, mimeType } : undefined
}

export function normalizeOriginalRepresentation(
  representation: unknown,
  mediaType: MediaType,
): OriginalMediaRepresentation | undefined {
  const fields = normalizeRepresentationFields(representation)
  if (!fields) {
    return undefined
  }

  const { mimeType, ...rest } = fields
  if (!isOriginalMediaMimeType(mimeType)) {
    return undefined
  }

  if (isSvgMediaMimeType(mimeType) && !isSvgAllowedAsOriginal(mediaType)) return
  const revision =
    isRecord(representation) && normalizeNonEmptyString(representation.revision)
  return {
    ...rest,
    mimeType,
    ...(revision
      ? { revision, annotationReady: representation.annotationReady === true }
      : {}),
  }
}

function normalizeThumbnailMap(
  thumbnails: unknown,
): Readonly<Partial<Record<ThumbnailSize, RasterMediaRepresentation>>> {
  if (!isRecord(thumbnails)) {
    return {}
  }

  const normalizedThumbnails: Partial<
    Record<ThumbnailSize, RasterMediaRepresentation>
  > = {}

  for (const thumbnailSize of ThumbnailSizes) {
    const thumbnail = normalizeRasterRepresentation(
      (thumbnails as ThumbnailDtoMap)[thumbnailSize],
    )
    if (thumbnail) {
      normalizedThumbnails[thumbnailSize] = thumbnail
    }
  }

  return normalizedThumbnails
}

function tileDimension(value: unknown): number | undefined {
  const size = normalizePositiveInteger(value)
  return size && size <= 65535 ? size : undefined
}

function normalizeTiles(
  value: unknown,
  original: OriginalMediaRepresentation,
): MediaTileSet | undefined {
  if (!isRecord(value) || original.mimeType !== 'image/jpeg') return
  const width = tileDimension(value.width)
  const height = tileDimension(value.height)
  const maxDivisor = normalizePositiveInteger(value.maxDivisor)
  const validLevel =
    maxDivisor !== undefined && [1, 2, 4, 8].includes(maxDivisor)
  if (!width || !height || !validLevel || value.tileSize !== 512) return
  if (
    !(
      (width === original.width && height === original.height) ||
      (height === original.width && width === original.height)
    )
  )
    return
  const revision = normalizeNonEmptyString(value.revision)
  if (value.revision !== undefined && !revision) return
  return { width, height, maxDivisor, tileSize: 512, revision }
}

export function normalizeMediaRepresentations(
  representations: unknown,
  mediaType: MediaType,
): MediaRepresentations | undefined {
  if (!isRecord(representations)) {
    return undefined
  }

  const { original, display, thumbnails, tiles } =
    representations as MediaRepresentationsDto
  const normalizedOriginal = normalizeOriginalRepresentation(
    original,
    mediaType,
  )
  if (!normalizedOriginal) {
    return undefined
  }

  const normalizedDisplay = normalizeRasterRepresentation(display)
  const tileSet =
    mediaType === 'PHOTO' &&
    normalizedDisplay?.width &&
    normalizedDisplay.height
      ? normalizeTiles(tiles, normalizedOriginal)
      : undefined

  return {
    original: normalizedOriginal,
    ...(tileSet ? { tiles: tileSet } : {}),
    ...(normalizedDisplay ? { display: normalizedDisplay } : {}),
    thumbnails: normalizeThumbnailMap(thumbnails),
  }
}
