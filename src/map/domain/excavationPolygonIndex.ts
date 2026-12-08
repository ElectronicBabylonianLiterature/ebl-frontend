import type { Feature, FeatureCollection, Geometry } from 'geojson'
import {
  type BoundingBox,
  boundingBoxOfGeometry,
  unionBoundingBoxes,
} from 'map/domain/mapGeometry'
import { geodesicAreaSquareKm } from 'map/domain/geodesicArea'
import {
  MAP_SITE_IDS,
  MAP_SITE_POLYGON_COUNTS,
  isMapSiteId,
} from 'fragmentarium/domain/mapSites'

export const EXCAVATION_POLYGON_GEOJSON_URL = '/map-data/findspots/all.geojson'

export interface ExcavationPolygon {
  readonly polygonId: string
  readonly siteId: string
  readonly name: string | null
  readonly bounds: BoundingBox | null
  readonly areaSquareKm: number | null
  readonly geometry: Geometry
}

export type ExcavationPolygonIndex = ReadonlyMap<
  string,
  readonly ExcavationPolygon[]
>

interface ExcavationAreaGroup {
  readonly polygons: readonly ExcavationPolygon[]
  readonly context: readonly ExcavationPolygon[]
  readonly bounds: BoundingBox
}

export function resolveExcavationAreaGroup(
  index: ExcavationPolygonIndex,
  siteId: string,
  polygonIds: readonly string[],
): ExcavationAreaGroup | null {
  const context = (index.get(siteId) ?? []).filter(
    (polygon) =>
      polygon.siteId === siteId &&
      polygon.areaSquareKm !== null &&
      polygon.bounds !== null,
  )
  const requestedIds = new Set(polygonIds)
  const polygons = context.filter((polygon) =>
    requestedIds.has(polygon.polygonId),
  )
  if (polygons.length !== polygonIds.length) return null

  const bounds = unionBoundingBoxes(polygons.map((polygon) => polygon.bounds))
  return bounds && { polygons, context, bounds }
}

export function usablePolygonIndex(state: {
  readonly index: ExcavationPolygonIndex
  readonly isLoaded: boolean
  readonly error: Error | null
}): ExcavationPolygonIndex | null {
  return state.isLoaded && state.error === null ? state.index : null
}

export function findExcavationPolygon(
  index: ExcavationPolygonIndex,
  polygonId: string | null,
): ExcavationPolygon | null {
  if (polygonId === null) return null
  for (const polygons of index.values()) {
    const match = polygons.find((polygon) => polygon.polygonId === polygonId)
    if (match) return match
  }
  return null
}

export function sortedExcavationPolygons(
  index: ExcavationPolygonIndex,
): readonly ExcavationPolygon[] {
  return [...index.values()]
    .flatMap((polygons) => [...polygons])
    .sort((left, right) =>
      (left.name ?? left.polygonId).localeCompare(
        right.name ?? right.polygonId,
      ),
    )
}

function propertyString(
  feature: Feature<Geometry, Record<string, unknown> | null>,
  key: string,
): string | null {
  const value = feature.properties?.[key]
  return typeof value === 'string' && value.trim() !== '' ? value : null
}

function toExcavationPolygon(
  feature: Feature<Geometry, Record<string, unknown> | null>,
): ExcavationPolygon | null {
  const polygonId = propertyString(feature, 'id')
  const siteId = propertyString(feature, 'siteId')
  const geometry = feature.geometry
  const hasPolygonGeometry =
    geometry?.type === 'Polygon' || geometry?.type === 'MultiPolygon'

  return polygonId &&
    isMapSiteId(siteId) &&
    feature.id === polygonId &&
    hasPolygonGeometry
    ? {
        polygonId,
        siteId,
        name: propertyString(feature, 'name'),
        bounds: boundingBoxOfGeometry(geometry),
        areaSquareKm: geodesicAreaSquareKm(geometry),
        geometry,
      }
    : null
}

export function buildExcavationPolygonIndex(
  collection: unknown,
): ExcavationPolygonIndex {
  const features = (collection as FeatureCollection | undefined)?.features
  if (!Array.isArray(features)) return new Map()

  const index = new Map<string, ExcavationPolygon[]>()
  const seenPolygonIds = new Set<string>()

  for (const feature of features) {
    if (!feature || typeof feature !== 'object' || feature.type !== 'Feature')
      continue
    const polygon = toExcavationPolygon(feature)
    if (!polygon || seenPolygonIds.has(polygon.polygonId)) continue

    seenPolygonIds.add(polygon.polygonId)
    index.set(polygon.siteId, [...(index.get(polygon.siteId) ?? []), polygon])
  }

  return index
}

function validateCanonicalCollection(
  collection: unknown,
  index: ExcavationPolygonIndex,
): void {
  const candidate = collection as Partial<FeatureCollection> | null
  const expectedTotal = MAP_SITE_IDS.reduce(
    (total, siteId) => total + MAP_SITE_POLYGON_COUNTS[siteId],
    0,
  )
  if (
    candidate?.type !== 'FeatureCollection' ||
    !Array.isArray(candidate.features) ||
    candidate.features.length !== expectedTotal
  ) {
    throw new Error('Excavation polygon asset has an invalid collection shape')
  }

  for (const siteId of MAP_SITE_IDS) {
    const polygons = index.get(siteId) ?? []
    if (
      polygons.length !== MAP_SITE_POLYGON_COUNTS[siteId] ||
      polygons.some(
        (polygon) =>
          polygon.name === null ||
          polygon.bounds === null ||
          polygon.areaSquareKm === null,
      )
    ) {
      throw new Error(`Excavation polygon asset is invalid for ${siteId}`)
    }
  }
}

export async function fetchExcavationPolygonIndex(
  reload = false,
): Promise<ExcavationPolygonIndex> {
  const response = reload
    ? await fetch(EXCAVATION_POLYGON_GEOJSON_URL, { cache: 'reload' })
    : await fetch(EXCAVATION_POLYGON_GEOJSON_URL)
  if (!response.ok) {
    throw new Error(
      `Excavation polygon assets unavailable (${response.status})`,
    )
  }

  const collection: unknown = await response.json()
  const index = buildExcavationPolygonIndex(collection)
  validateCanonicalCollection(collection, index)
  return index
}

let indexRequest: Promise<ExcavationPolygonIndex> | undefined
let refreshRequest: Promise<ExcavationPolygonIndex> | undefined

export function loadExcavationPolygonIndex(
  reload = false,
): Promise<ExcavationPolygonIndex> {
  const existing = reload ? refreshRequest : indexRequest
  if (existing) return existing

  const request = fetchExcavationPolygonIndex(reload)
    .catch((error: unknown) => {
      if (indexRequest === request) indexRequest = undefined
      throw error
    })
    .finally(() => {
      if (refreshRequest === request) refreshRequest = undefined
    })
  indexRequest = request
  if (reload) refreshRequest = request
  return request
}
