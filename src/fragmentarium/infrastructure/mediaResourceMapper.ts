import {
  FragmentMedia,
  MediaReference,
  MediaResource,
  isMediaType,
} from 'fragmentarium/domain/media'
import {
  FragmentMediaResponseDto,
  MediaReferenceDto,
  MediaResourceDto,
} from 'fragmentarium/infrastructure/mediaDtos'
import { normalizeMediaRepresentations } from 'fragmentarium/infrastructure/mediaRepresentationMapper'
import {
  isRecord,
  normalizeNonEmptyString,
  normalizeNonNegativeInteger,
} from 'fragmentarium/infrastructure/mediaMapperValidation'

export function normalizeMediaReference(
  reference: unknown,
): MediaReference | undefined {
  if (!isRecord(reference)) {
    return undefined
  }

  const dto = reference as MediaReferenceDto
  const normalizedId = normalizeNonEmptyString(dto.id)
  if (!normalizedId) {
    return undefined
  }
  const pages = normalizeNonEmptyString(dto.pages)
  const notes = normalizeNonEmptyString(dto.notes)
  return {
    id: normalizedId,
    ...(pages && { pages }),
    ...(notes && { notes }),
  }
}

function normalizeMediaReferences(
  references: unknown,
): readonly MediaReference[] {
  return Array.isArray(references)
    ? references
        .map((reference) => normalizeMediaReference(reference))
        .filter((reference): reference is MediaReference => Boolean(reference))
    : []
}

export function normalizeMediaResource(
  resource: unknown,
): MediaResource | undefined {
  if (!isRecord(resource)) {
    return undefined
  }

  const {
    id,
    type,
    sortOrder,
    isPrimary,
    caption,
    attribution,
    references,
    representations,
  } = resource as MediaResourceDto

  const normalizedId = normalizeNonEmptyString(id)
  if (!normalizedId || !isMediaType(type)) {
    return undefined
  }

  const normalizedSortOrder = normalizeNonNegativeInteger(sortOrder)
  if (normalizedSortOrder === undefined || typeof isPrimary !== 'boolean') {
    return undefined
  }

  const normalizedRepresentations = normalizeMediaRepresentations(
    representations,
    type,
  )
  if (!normalizedRepresentations) {
    return undefined
  }

  const normalizedCaption = normalizeNonEmptyString(caption)
  const normalizedAttribution = normalizeNonEmptyString(attribution)

  return {
    id: normalizedId,
    type,
    sortOrder: normalizedSortOrder,
    isPrimary,
    ...(normalizedCaption ? { caption: normalizedCaption } : {}),
    ...(normalizedAttribution ? { attribution: normalizedAttribution } : {}),
    references: normalizeMediaReferences(references),
    representations: normalizedRepresentations,
  }
}

export function normalizeFragmentMediaResponse(
  response: FragmentMediaResponseDto | null | undefined,
): FragmentMedia {
  const resources = Array.isArray(response?.media) ? response.media : []
  const media: MediaResource[] = []
  const ids = new Set<string>()
  let hasInvalidMedia = false
  for (const resource of resources) {
    const id = isRecord(resource) && normalizeNonEmptyString(resource.id)
    if (!id || ids.has(id)) {
      hasInvalidMedia = true
      continue
    }
    ids.add(id)
    const type = normalizeNonEmptyString(resource.type)
    if (type && !isMediaType(type)) continue
    const item = normalizeMediaResource(resource)
    if (item) media.push(item)
    else hasInvalidMedia = true
  }
  return { media, hasInvalidMedia }
}
