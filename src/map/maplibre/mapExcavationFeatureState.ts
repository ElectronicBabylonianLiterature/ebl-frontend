import type { Map as MapLibreMap } from 'maplibre-gl'
import { EXCAVATION_AREAS_SOURCE_ID } from 'map/domain/mapLayerIds'
import {
  featureStateFor,
  type PolygonVisualizationValues,
} from 'map/domain/mapVisualizationValues'

export function applySelection(
  map: MapLibreMap,
  previousIds: readonly string[],
  nextIds: readonly string[],
): void {
  const next = new Set(nextIds)
  for (const id of previousIds) {
    if (!next.has(id)) {
      map.setFeatureState(
        { source: EXCAVATION_AREAS_SOURCE_ID, id },
        { selected: false },
      )
    }
  }
  for (const id of next) {
    map.setFeatureState(
      { source: EXCAVATION_AREAS_SOURCE_ID, id },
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
