export interface HistoricalMap {
  readonly id: string
  readonly siteName: string
  readonly title: string
  readonly description: string
  readonly attribution: string
  readonly tileUrl: string
  readonly bounds: [number, number, number, number]
  readonly minZoom: number
  readonly maxZoom: number
  readonly tileSize: number
  readonly defaultOpacity: number
}

export const HISTORICAL_MAPS_PATH = '/historical-maps'
export const HISTORICAL_MAP_ID = /^[a-z0-9][a-z0-9-]{0,80}$/

function isInvalidExtent(start: number, end: number, limit: number): boolean {
  return start < -limit || end > limit || start >= end
}

function parseBounds(value: unknown): HistoricalMap['bounds'] {
  if (
    !Array.isArray(value) ||
    value.length !== 4 ||
    !value.every(Number.isFinite)
  ) {
    throw new Error('Invalid historical map bounds')
  }
  const [west, south, east, north] = value as HistoricalMap['bounds']
  if (isInvalidExtent(west, east, 180) || isInvalidExtent(south, north, 85)) {
    throw new Error('Invalid historical map extent')
  }
  return [west, south, east, north]
}

function isZoom(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= 22
  )
}

function isMapId(value: unknown): value is string {
  return typeof value === 'string' && HISTORICAL_MAP_ID.test(value)
}

function isOpacity(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && value <= 1
}

function decodeHistoricalMap(value: unknown): HistoricalMap {
  if (!value || typeof value !== 'object')
    throw new Error('Invalid historical map')
  const {
    id,
    siteId,
    siteName,
    title,
    description,
    attribution,
    bounds,
    minZoom,
    maxZoom,
    tileSize,
    defaultOpacity,
  } = value as Record<string, unknown>
  const hasValidIds = isMapId(id) && isMapId(siteId)
  const hasPlanText =
    typeof siteName === 'string' &&
    typeof title === 'string' &&
    typeof description === 'string' &&
    typeof attribution === 'string'
  const hasZoomRange = isZoom(minZoom) && isZoom(maxZoom) && minZoom <= maxZoom
  const hasTileSettings = tileSize === 256 && isOpacity(defaultOpacity)
  if (!hasValidIds || !hasPlanText || !hasZoomRange || !hasTileSettings) {
    throw new Error('Invalid historical map metadata')
  }
  return {
    id,
    siteName,
    title,
    description,
    attribution,
    tileUrl: `${HISTORICAL_MAPS_PATH}/${siteId}/${id}/tiles/{z}/{x}/{y}.png`,
    bounds: parseBounds(bounds),
    minZoom,
    maxZoom,
    tileSize,
    defaultOpacity,
  }
}

export function decodeHistoricalMaps(value: unknown): readonly HistoricalMap[] {
  if (!Array.isArray(value)) throw new Error('Invalid historical maps catalog')
  const maps = value.map(decodeHistoricalMap)
  if (new Set(maps.map(({ id }) => id)).size !== maps.length) {
    throw new Error('Duplicate historical map IDs')
  }
  return maps
}
