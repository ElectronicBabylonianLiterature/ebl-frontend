import type { Map as MapLibreMap } from 'maplibre-gl'
import { applyVisualizationValues } from 'map/maplibre/mapExcavationFeatureState'
import type { PolygonVisualizationValue } from 'map/domain/mapVisualizationValues'

const value: PolygonVisualizationValue = {
  polygonId: 'area',
  dataAvailable: true,
  findspotCount: 1,
  accessibleFragmentCount: 1,
  areaSquareKm: null,
  densityAvailable: false,
  densityPerSquareKm: null,
  mappingEvidence: 'curated',
}

it('skips unchanged polygon state and still applies zero or an unavailable state', () => {
  const setFeatureState = jest.fn()
  const map = { setFeatureState } as unknown as MapLibreMap
  const previous = new Map([
    ['area', value],
    ['unavailable', { ...value, polygonId: 'unavailable' }],
    ['zero', { ...value, polygonId: 'zero' }],
  ])
  const next = new Map([
    ['area', { ...value }],
    ['unavailable', { ...value, dataAvailable: false }],
    ['zero', { ...value, accessibleFragmentCount: 0 }],
  ])
  applyVisualizationValues(map, next, previous)
  expect(setFeatureState).toHaveBeenCalledTimes(2)
  expect(setFeatureState).toHaveBeenCalledWith(
    expect.objectContaining({ id: 'unavailable' }),
    expect.objectContaining({ dataAvailable: false }),
  )
  expect(setFeatureState).toHaveBeenCalledWith(
    expect.objectContaining({ id: 'zero' }),
    expect.objectContaining({
      dataAvailable: true,
      accessibleFragmentCount: 0,
    }),
  )
})
