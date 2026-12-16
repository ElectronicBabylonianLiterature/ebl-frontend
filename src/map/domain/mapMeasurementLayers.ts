import type { FeatureCollection, Position } from 'geojson'
import type {
  AddLayerObject,
  GeoJSONSource,
  Map as MapLibreMap,
} from 'maplibre-gl'
import {
  type MeasurementMode,
  measurementPathPositions,
} from 'map/domain/mapMeasurement'

export const MEASUREMENT_SOURCE_ID = 'ebl-measurement'
export const MEASUREMENT_LINE_LAYER_ID = 'ebl-measurement-line'
export const MEASUREMENT_POINT_LAYER_ID = 'ebl-measurement-point'

const lineLayer: AddLayerObject = {
  id: MEASUREMENT_LINE_LAYER_ID,
  type: 'line',
  source: MEASUREMENT_SOURCE_ID,
  filter: ['==', ['geometry-type'], 'LineString'],
  paint: {
    'line-color': '#d63384',
    'line-width': 2,
    'line-dasharray': [2, 1],
  },
}

const pointLayer: AddLayerObject = {
  id: MEASUREMENT_POINT_LAYER_ID,
  type: 'circle',
  source: MEASUREMENT_SOURCE_ID,
  filter: ['==', ['geometry-type'], 'Point'],
  paint: {
    'circle-radius': 4,
    'circle-color': '#d63384',
    'circle-stroke-color': '#ffffff',
    'circle-stroke-width': 1,
  },
}

export function removeMeasurementLayers(map: MapLibreMap): void {
  ;[MEASUREMENT_POINT_LAYER_ID, MEASUREMENT_LINE_LAYER_ID].forEach((id) => {
    if (map.getLayer(id)) map.removeLayer(id)
  })
  if (map.getSource(MEASUREMENT_SOURCE_ID)) {
    map.removeSource(MEASUREMENT_SOURCE_ID)
  }
}

export function measurementCollection(
  mode: MeasurementMode,
  positions: readonly Position[],
): FeatureCollection {
  const points = positions.map((position) => ({
    type: 'Feature' as const,
    properties: {},
    geometry: { type: 'Point' as const, coordinates: [...position] },
  }))

  if (positions.length < 2) {
    return { type: 'FeatureCollection', features: points }
  }

  return {
    type: 'FeatureCollection',
    features: [
      ...points,
      {
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: measurementPathPositions(mode, positions),
        },
      },
    ],
  }
}

export function syncMeasurementGeometry(
  map: MapLibreMap,
  mode: MeasurementMode,
  positions: readonly Position[],
): void {
  const source = map.getSource<GeoJSONSource>(MEASUREMENT_SOURCE_ID)
  if (!source && !map.getStyle()) return

  const data = measurementCollection(mode, positions)
  if (source) source.setData(data)
  else map.addSource(MEASUREMENT_SOURCE_ID, { type: 'geojson', data })

  if (!map.getLayer(MEASUREMENT_LINE_LAYER_ID)) map.addLayer(lineLayer)
  if (!map.getLayer(MEASUREMENT_POINT_LAYER_ID)) map.addLayer(pointLayer)
}
