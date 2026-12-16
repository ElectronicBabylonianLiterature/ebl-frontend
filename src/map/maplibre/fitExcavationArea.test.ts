import type { Map as MapLibreMap } from 'maplibre-gl'
import { fitExcavationArea } from 'map/maplibre/fitExcavationArea'
import { excavationPolygon } from 'test-support/map-fixtures'

it('fits only a resolved area with bounds', () => {
  const fitBounds = jest.fn()
  const map = { fitBounds } as unknown as MapLibreMap
  const withBounds = excavationPolygon()
  const withoutBounds = excavationPolygon({
    polygonId: 'without',
    bounds: null,
  })
  const index = new Map([['assur', [withBounds, withoutBounds]]])

  fitExcavationArea(map, index, 'missing')
  fitExcavationArea(map, index, withoutBounds.polygonId)
  expect(fitBounds).not.toHaveBeenCalled()

  fitExcavationArea(map, index, withBounds.polygonId)
  expect(fitBounds).toHaveBeenCalledWith(withBounds.bounds, {
    padding: 40,
    maxZoom: 17,
  })
})
