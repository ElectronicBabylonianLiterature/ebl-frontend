export type LocationPrecision = 'excavation-area'
export type MatchMethod = 'curated' | 'verified-source'

export interface FindspotMapLocationFields {
  readonly findspotId: number
  readonly siteId: string
  readonly siteName: string
  readonly polygonIds: readonly string[]
  readonly locationPrecision: LocationPrecision
  readonly matchMethod: MatchMethod
  readonly sector?: string | null
  readonly area?: string | null
  readonly building?: string | null
  readonly room?: string | null
}

export interface FindspotMapDataDto extends FindspotMapLocationFields {
  readonly accessibleFragmentCount: number
}

export interface FindspotMapDataResponseDto {
  readonly findspots: readonly FindspotMapDataDto[]
}

export type FindspotMapData = FindspotMapDataDto

export interface FindspotMapDataDiagnostics {
  readonly exactDuplicateRows: number
  readonly conflictingDuplicateFindspots: number
  readonly conflictingDuplicateRows: number
  readonly rejectedRows: number
}

export interface SanitizedFindspotMapDataResponse {
  readonly findspots: readonly FindspotMapData[]
  readonly diagnostics: FindspotMapDataDiagnostics
}

export interface PolygonFindspotSummary {
  readonly polygonId: string
  readonly findspotIds: readonly number[]
  readonly findspotCount: number
  readonly accessibleFragmentCount: number
  readonly findspots: readonly FindspotMapData[]
}

export function isMapFindspotId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

export function isNonblankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== ''
}

function hasValidPolygonIds(value: unknown): boolean {
  if (!Array.isArray(value) || value.length === 0) return false
  return value.every(isNonblankString) && new Set(value).size === value.length
}

function hasValidEvidence(dto: Record<string, unknown>): boolean {
  return (
    dto.locationPrecision === 'excavation-area' &&
    (dto.matchMethod === 'curated' || dto.matchMethod === 'verified-source')
  )
}

function hasValidLocationMetadata(dto: Record<string, unknown>): boolean {
  return [dto.sector, dto.area, dto.building, dto.room].every(
    (value) =>
      value === undefined || value === null || typeof value === 'string',
  )
}

export function isFindspotMapLocationFields(
  value: unknown,
): value is FindspotMapLocationFields {
  if (!value || typeof value !== 'object') return false
  const dto = value as Record<string, unknown>
  if (!isMapFindspotId(dto.findspotId) || !hasValidPolygonIds(dto.polygonIds))
    return false
  return (
    [dto.siteId, dto.siteName].every(isNonblankString) &&
    hasValidEvidence(dto) &&
    hasValidLocationMetadata(dto)
  )
}

export function sanitizeFindspotMapData(
  value: unknown,
): FindspotMapData | null {
  if (
    !isFindspotMapLocationFields(value) ||
    !('accessibleFragmentCount' in value) ||
    !isMapFindspotId(value.accessibleFragmentCount)
  )
    return null
  const {
    findspotId,
    siteId,
    siteName,
    polygonIds,
    accessibleFragmentCount,
    locationPrecision,
    matchMethod,
    sector,
    area,
    building,
    room,
  } = value

  return {
    findspotId,
    siteId,
    siteName,
    polygonIds,
    accessibleFragmentCount,
    locationPrecision,
    matchMethod,
    sector: sector ?? null,
    area: area ?? null,
    building: building ?? null,
    room: room ?? null,
  }
}
