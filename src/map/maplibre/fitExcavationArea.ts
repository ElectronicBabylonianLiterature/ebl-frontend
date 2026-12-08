import type { Map as MapLibreMap } from 'maplibre-gl'
import {
  type ExcavationPolygonIndex,
  findExcavationPolygon,
} from 'map/domain/excavationPolygonIndex'
import type { BoundingBox } from 'map/domain/mapGeometry'

export function fitExcavationBounds(
  map: MapLibreMap | null,
  bounds: BoundingBox,
): void {
  map?.fitBounds([...bounds], { padding: 40, maxZoom: 17 })
}

export function fitExcavationArea(
  map: MapLibreMap | null,
  polygonIndex: ExcavationPolygonIndex,
  polygonId: string,
): void {
  const polygon = findExcavationPolygon(polygonIndex, polygonId)
  if (polygon?.bounds) fitExcavationBounds(map, polygon.bounds)
}
