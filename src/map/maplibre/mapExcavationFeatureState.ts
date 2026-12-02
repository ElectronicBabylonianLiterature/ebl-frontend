import type { Map as MapLibreMap } from 'maplibre-gl'
import { EXCAVATION_AREAS_SOURCE_ID } from 'map/domain/mapLayerIds'
import {
  featureStateFor,
  type PolygonVisualizationValues,
} from 'map/domain/mapVisualizationValues'

export function applySelection(
  map: MapLibreMap,
  previousId: string | null,
  nextId: string | null,
): void {
  if (previousId && previousId !== nextId) {
    map.setFeatureState(
      { source: EXCAVATION_AREAS_SOURCE_ID, id: previousId },
      { selected: false },
    )
  }
  if (nextId) {
    map.setFeatureState(
      { source: EXCAVATION_AREAS_SOURCE_ID, id: nextId },
      { selected: true },
    )
  }
}

export function applyVisualizationValues(
  map: MapLibreMap,
  values: PolygonVisualizationValues,
  previousValues?: PolygonVisualizationValues,
): void {
  values.forEach((value, polygonId) => {
    const state = featureStateFor(value)
    const previous = previousValues?.get(polygonId)
    if (previous) {
      const previousState = featureStateFor(previous)
      if (Object.keys(state).every((key) => state[key] === previousState[key]))
        return
    }
    map.setFeatureState(
      { source: EXCAVATION_AREAS_SOURCE_ID, id: polygonId },
      state,
    )
  })
}
