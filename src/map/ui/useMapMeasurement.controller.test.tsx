import { act, renderHook } from '@testing-library/react'
import {
  mockGetCenter,
  mockMapInstance,
  resetMapMocks,
} from 'map/testSupport/mapLibreMock'
import useMapMeasurement from 'map/ui/useMapMeasurement'
import { asLibreMap } from 'test-support/maplibre-map-helpers'

jest.mock('maplibre-gl')

beforeEach(resetMapMocks)

it('recalculates the same points when the measurement mode changes', () => {
  const mapRef = { current: asLibreMap(mockMapInstance) }
  const { result } = renderHook(() => useMapMeasurement(mapRef, true))
  act(() => result.current.addPointAtCenter())
  mockGetCenter.mockReturnValue({ lng: 44, lat: 35 })
  act(() => result.current.addPointAtCenter())
  const distance = result.current.measurement.valueInBaseUnits ?? 0
  expect(distance).toBeGreaterThan(0)

  act(() => result.current.setMode('area'))
  expect(result.current.mode).toBe('area')
  expect(result.current.pointCount).toBe(2)
  expect(result.current.measurement.label).toBe('Add 1 more point.')

  mockGetCenter.mockReturnValue({ lng: 44, lat: 34 })
  act(() => result.current.addPointAtCenter())
  expect(result.current.measurement.valueInBaseUnits).toBeGreaterThan(0)

  act(() => result.current.setMode('distance'))
  expect(result.current.pointCount).toBe(3)
  expect(result.current.measurement.valueInBaseUnits).toBeGreaterThan(distance)
})

it.each([
  { reason: 'the map is unavailable', hasMap: false, active: true },
  { reason: 'the tool is inactive', hasMap: true, active: false },
])('ignores center-point commands when $reason', ({ hasMap, active }) => {
  const mapRef = { current: hasMap ? asLibreMap(mockMapInstance) : null }
  const { result } = renderHook(() => useMapMeasurement(mapRef, active))

  act(() => result.current.addPointAtCenter())

  expect(mockGetCenter).not.toHaveBeenCalled()
  expect(result.current.pointCount).toBe(0)
})

it('keeps existing points when the map reports an invalid center', () => {
  const mapRef = { current: asLibreMap(mockMapInstance) }
  const { result } = renderHook(() => useMapMeasurement(mapRef, true))
  act(() => result.current.addPointAtCenter())
  mockGetCenter.mockReturnValue({ lng: Number.NaN, lat: 35 })

  act(() => result.current.addPointAtCenter())

  expect(result.current.pointCount).toBe(1)
})

it('ignores consecutive duplicate points while retaining a return to an earlier point', () => {
  const mapRef = { current: asLibreMap(mockMapInstance) }
  const { result } = renderHook(() => useMapMeasurement(mapRef, true))
  act(() => {
    result.current.addPointAtCenter()
    result.current.addPointAtCenter()
  })
  expect(result.current.pointCount).toBe(1)

  mockGetCenter.mockReturnValue({ lng: 44, lat: 33 })
  act(() => result.current.addPointAtCenter())
  mockGetCenter.mockReturnValue({ lng: 43.25, lat: 35.45 })
  act(() => result.current.addPointAtCenter())

  expect(result.current.pointCount).toBe(3)
})
