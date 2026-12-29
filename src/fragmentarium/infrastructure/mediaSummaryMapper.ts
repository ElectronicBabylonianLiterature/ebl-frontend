import {
  MediaSummary,
  MediaSummaryPrimary,
  isMediaType,
} from 'fragmentarium/domain/media'
import {
  MediaSummaryDto,
  MediaSummaryPrimaryDto,
} from 'fragmentarium/infrastructure/mediaDtos'
import { normalizeRasterRepresentation } from 'fragmentarium/infrastructure/mediaRepresentationMapper'
import {
  isRecord,
  normalizeNonEmptyString,
  normalizeNonNegativeInteger,
} from 'fragmentarium/infrastructure/mediaMapperValidation'

function normalizePrimary(primary: unknown): MediaSummaryPrimary | undefined {
  if (!isRecord(primary)) return undefined

  const { id, type, thumbnail } = primary as MediaSummaryPrimaryDto
  const normalizedId = normalizeNonEmptyString(id)
  if (!normalizedId || !isMediaType(type)) return undefined

  const normalizedThumbnail = normalizeRasterRepresentation(thumbnail)
  return {
    id: normalizedId,
    type,
    ...(normalizedThumbnail ? { thumbnail: normalizedThumbnail } : {}),
  }
}

export function normalizeMediaSummary(
  mediaSummary: unknown,
): MediaSummary | null {
  if (!isRecord(mediaSummary)) return null

  const { count, types, primary, thumbnailMediaId, thumbnail } =
    mediaSummary as MediaSummaryDto
  const normalizedCount = normalizeNonNegativeInteger(count)
  if (normalizedCount === undefined || !Array.isArray(types)) return null
  if (normalizedCount === 0) {
    return primary === undefined || primary === null
      ? { count: 0, types: [] }
      : null
  }

  const normalizedPrimary = normalizePrimary(primary)
  const knownTypes = new Set(types.filter(isMediaType))
  if (normalizedPrimary) knownTypes.add(normalizedPrimary.type)
  if (knownTypes.size === 0 || knownTypes.size > normalizedCount) return null

  const fallbackId = normalizeNonEmptyString(thumbnailMediaId)
  const fallback = normalizeRasterRepresentation(thumbnail)
  return {
    count: normalizedCount,
    types: Array.from(knownTypes),
    ...(normalizedPrimary ? { primary: normalizedPrimary } : {}),
    ...(!normalizedPrimary?.thumbnail && fallbackId && fallback
      ? { fallbackThumbnail: { id: fallbackId, thumbnail: fallback } }
      : {}),
  }
}
