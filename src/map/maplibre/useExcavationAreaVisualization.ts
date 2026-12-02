import { useEffect, useRef } from 'react'
import type { MutableRefObject } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { ExcavationPolygonIndex } from 'map/domain/excavationPolygonIndex'
import { MAP_STYLE_LOAD_EVENT } from 'map/maplibre/mapLayers'
import { EXCAVATION_AREAS_SOURCE_ID } from 'map/domain/mapLayerIds'
import { applyExcavationPaint } from 'map/domain/mapChoroplethLayers'
import {
  CATEGORICAL_PAINT,
  type ExcavationPaint,
} from 'map/maplibre/mapExcavationPaint'
import type { PolygonVisualizationValues } from 'map/domain/mapVisualizationValues'
import { applyVisualizationValues } from 'map/maplibre/mapExcavationFeatureState'

const EMPTY_VALUES: PolygonVisualizationValues = new Map()

interface VisualizationContext {
  readonly map: MapLibreMap
  readonly source: ReturnType<MapLibreMap['getSource']>
  readonly polygonIndex: ExcavationPolygonIndex | null
  readonly retryVersion: number
}

interface AppliedValues extends VisualizationContext {
  readonly values: PolygonVisualizationValues
}

function previousValues(
  previous: AppliedValues | undefined,
  current: VisualizationContext,
): PolygonVisualizationValues | undefined {
  if (!previous) return undefined
  const sameSource =
    previous.map === current.map && previous.source === current.source
  const sameGeometry =
    previous.polygonIndex === current.polygonIndex &&
    previous.retryVersion === current.retryVersion
  return sameSource && sameGeometry ? previous.values : undefined
}

function subscribeToCurrentMapStyle(
  mapRef: MutableRefObject<MapLibreMap | null>,
  update: (map: MapLibreMap, freshStyle: boolean) => void,
): (() => void) | undefined {
  const map = mapRef.current
  if (!map) return undefined

  let isActive = true
  const run = (freshStyle: boolean): void => {
    if (isActive && mapRef.current === map && map.getStyle())
      update(map, freshStyle)
  }
  const onStyleLoad = (): void => run(true)
  map.on(MAP_STYLE_LOAD_EVENT, onStyleLoad)
  run(false)

  return () => {
    isActive = false
    map.off(MAP_STYLE_LOAD_EVENT, onStyleLoad)
  }
}

export default function useExcavationAreaVisualization(
  mapRef: MutableRefObject<MapLibreMap | null>,
  paint: ExcavationPaint | undefined,
  values: PolygonVisualizationValues | undefined,
  polygonIndex: ExcavationPolygonIndex | null,
  retryVersion: number,
): void {
  const applied = useRef<AppliedValues>()
  useEffect(
    () =>
      subscribeToCurrentMapStyle(mapRef, (map) => {
        applyExcavationPaint(map, paint ?? CATEGORICAL_PAINT)
      }),
    [mapRef, paint, polygonIndex, retryVersion],
  )

  useEffect(
    () =>
      subscribeToCurrentMapStyle(mapRef, (map, freshStyle) => {
        const source = map.getSource(EXCAVATION_AREAS_SOURCE_ID)
        if (!source) return
        const context = { map, source, polygonIndex, retryVersion }
        const next = values ?? EMPTY_VALUES
        applyVisualizationValues(
          map,
          next,
          freshStyle ? undefined : previousValues(applied.current, context),
        )
        applied.current = { ...context, values: next }
      }),
    [mapRef, values, polygonIndex, retryVersion],
  )
}
