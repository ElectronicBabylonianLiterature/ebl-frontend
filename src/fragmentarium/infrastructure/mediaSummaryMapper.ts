import {
  MediaSummary,
  MediaSummaryPrimary,
  MediaType,
  isMediaType,
} from 'fragmentarium/domain/media'
import {
  MediaSummaryCompatibilityDto,
  MediaSummaryDto,
  MediaSummaryPrimaryDto,
} from 'fragmentarium/infrastructure/mediaDtos'
import { normalizeRasterRepresentation } from 'fragmentarium/infrastructure/mediaRepresentationMapper'
import {
  isRecord,
  normalizeNonEmptyString,
  normalizeNonNegativeInteger,
  normalizeRelativeMediaUrl,
} from 'fragmentarium/infrastructure/mediaMapperValidation'

export interface NormalizedMediaSummaryCompatibility {
  readonly mediaSummary: MediaSummary | null
  readonly legacyThumbnailPath: string | null
  readonly newSummaryIsMalformed: boolean
  readonly hasUnrecognizedMedia: boolean
}

interface MediaSummaryNormalizationResult {
  readonly mediaSummary: MediaSummary | null
  readonly hasCriticalError: boolean
  readonly hasUnrecognizedMedia: boolean
}

function normalizeMediaTypes(values: readonly unknown[]): MediaType[] {
  const mediaTypes = values.filter(isMediaType)
  return Array.from(new Set(mediaTypes))
}

function normalizeMediaSummaryPrimaryInternal(
  primary: unknown,
): MediaSummaryPrimary | undefined {
  if (!isRecord(primary)) {
    return undefined
  }

  const { id, type, thumbnail } = primary as MediaSummaryPrimaryDto
  const normalizedId = normalizeNonEmptyString(id)
  if (!normalizedId || !isMediaType(type)) {
    return undefined
  }

  const normalizedThumbnail = normalizeRasterRepresentation(thumbnail)
  return normalizedThumbnail
    ? {
        id: normalizedId,
        type,
        thumbnail: normalizedThumbnail,
      }
    : {
        id: normalizedId,
        type,
      }
}

function normalizeMediaSummaryWithDiagnostics(
  mediaSummary: unknown,
): MediaSummaryNormalizationResult {
  if (!isRecord(mediaSummary)) {
    return {
      mediaSummary: null,
      hasCriticalError: true,
      hasUnrecognizedMedia: false,
    }
  }

  const { count, types, primary } = mediaSummary as MediaSummaryDto
  const normalizedCount = normalizeNonNegativeInteger(count)
  if (normalizedCount === undefined || !Array.isArray(types)) {
    return {
      mediaSummary: null,
      hasCriticalError: true,
      hasUnrecognizedMedia: false,
    }
  }

  const normalizedPrimary = normalizeMediaSummaryPrimaryInternal(primary)
  const normalizedTypes = normalizeMediaTypes(types)
  const hasUnrecognizedMedia =
    types.some((type) => typeof type === 'string' && !isMediaType(type)) ||
    (isRecord(primary) &&
      typeof (primary as MediaSummaryPrimaryDto).type === 'string' &&
      !isMediaType((primary as MediaSummaryPrimaryDto).type))

  if (normalizedPrimary && !normalizedTypes.includes(normalizedPrimary.type)) {
    normalizedTypes.push(normalizedPrimary.type)
  }

  const hasCriticalError =
    (primary !== undefined && primary !== null && normalizedCount === 0) ||
    (normalizedCount > 0 &&
      (normalizedTypes.length === 0 ||
        normalizedTypes.length > normalizedCount))

  if (normalizedCount === 0) {
    return {
      mediaSummary: { count: 0, types: [] },
      hasCriticalError,
      hasUnrecognizedMedia,
    }
  }

  const id = normalizeNonEmptyString(mediaSummary.thumbnailMediaId)
  const thumbnail = normalizeRasterRepresentation(mediaSummary.thumbnail)
  return {
    mediaSummary: {
      count: normalizedCount,
      types: normalizedTypes,
      ...(normalizedPrimary ? { primary: normalizedPrimary } : {}),
      ...(!normalizedPrimary?.thumbnail && id && thumbnail
        ? { fallbackThumbnail: { id, thumbnail } }
        : {}),
    },
    hasCriticalError,
    hasUnrecognizedMedia,
  }
}

function createLegacyPhotoSummary(): MediaSummary {
  return {
    count: 1,
    types: ['PHOTO'],
  }
}

function normalizeLegacyThumbnailPath(thumbnailPath: unknown): string | null {
  return normalizeRelativeMediaUrl(thumbnailPath) ?? null
}

function hasPrimaryThumbnail(mediaSummary: MediaSummary): boolean {
  return mediaSummary.primary?.thumbnail !== undefined
}

export function normalizeMediaSummary(
  mediaSummary: unknown,
): MediaSummary | null {
  const normalized = normalizeMediaSummaryWithDiagnostics(mediaSummary)
  return normalized.hasCriticalError || normalized.hasUnrecognizedMedia
    ? null
    : normalized.mediaSummary
}

export function normalizeLegacyMediaSummary(
  hasPhoto: unknown,
  thumbnailPath?: unknown,
): NormalizedMediaSummaryCompatibility {
  return {
    mediaSummary: hasPhoto === true ? createLegacyPhotoSummary() : null,
    legacyThumbnailPath: normalizeLegacyThumbnailPath(thumbnailPath),
    newSummaryIsMalformed: false,
    hasUnrecognizedMedia: false,
  }
}

function wasNewSummaryProvided(newSummaryValue: unknown): boolean {
  return newSummaryValue !== undefined && newSummaryValue !== null
}

export function normalizeCompatibleMediaSummary(
  compatibility: MediaSummaryCompatibilityDto | null | undefined,
): NormalizedMediaSummaryCompatibility {
  const normalizedNewSummary = normalizeMediaSummaryWithDiagnostics(
    compatibility?.mediaSummary,
  )

  const normalizedLegacySummary = normalizeLegacyMediaSummary(
    compatibility?.hasPhoto,
    compatibility?.thumbnailPath,
  )

  const newSummaryIsMalformed =
    wasNewSummaryProvided(compatibility?.mediaSummary) &&
    normalizedNewSummary.hasCriticalError
  const { hasUnrecognizedMedia } = normalizedNewSummary

  if (
    normalizedNewSummary.mediaSummary &&
    !normalizedNewSummary.hasCriticalError
  ) {
    if (
      normalizedNewSummary.mediaSummary.count === 0 &&
      normalizedLegacySummary.mediaSummary
    ) {
      return {
        ...normalizedLegacySummary,
        newSummaryIsMalformed,
        hasUnrecognizedMedia,
      }
    }

    return {
      mediaSummary: normalizedNewSummary.mediaSummary,
      legacyThumbnailPath: hasPrimaryThumbnail(
        normalizedNewSummary.mediaSummary,
      )
        ? null
        : normalizedLegacySummary.legacyThumbnailPath,
      newSummaryIsMalformed,
      hasUnrecognizedMedia,
    }
  }

  return normalizedLegacySummary.mediaSummary
    ? {
        ...normalizedLegacySummary,
        newSummaryIsMalformed,
        hasUnrecognizedMedia,
      }
    : {
        mediaSummary: null,
        legacyThumbnailPath: normalizedLegacySummary.legacyThumbnailPath,
        newSummaryIsMalformed,
        hasUnrecognizedMedia,
      }
}
