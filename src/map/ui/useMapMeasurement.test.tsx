import React, { useRef } from 'react'
import { act, render, renderHook } from '@testing-library/react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import {
  clearMockStyleResources,
  deferMapLoad,
  mockAddLayer,
  mockAddSource,
  mockCanvas,
  mockGetSource,
  mockMapInstance,
  mockRemove,
  mockSetData,
  resetMapMocks,
  triggerMapEvent,
} from 'map/testSupport/mapLibreMock'
import { MAX_MEASUREMENT_POINTS } from 'map/domain/mapMeasurement'
import useMapMeasurement from 'map/ui/useMapMeasurement'
import type { MeasurementController } from 'map/ui/useMapMeasurement'
import { asLibreMap } from 'test-support/maplibre-map-helpers'
import {
  rejectDisposedMapAccess,
  useDisposingMockMap,
} from 'map/testSupport/mapLibreDisposedMock.testSupport'

jest.mock('maplibre-gl')

function useHarness(isActive: boolean): MeasurementController {
  const mapRef = useRef<MapLibreMap | null>(asLibreMap(mockMapInstance))
  return useMapMeasurement(mapRef, isActive)
}

function OwnerTeardownHarness(): null {
  const mapRef = useDisposingMockMap()
  useMapMeasurement(mapRef, true)
  return null
}

describe('useMapMeasurement', () => {
  beforeEach(resetMapMocks)

  it('initializes its source once and installs both layers', () => {
    mockAddSource.mockImplementationOnce(() => {
      mockGetSource.mockReturnValue({ setData: mockSetData })
    })
    renderHook(() => useHarness(true))

    expect(mockAddSource).toHaveBeenCalledWith('ebl-measurement', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] },
    })
    expect(mockAddSource).toHaveBeenCalledTimes(1)
    expect(mockSetData).not.toHaveBeenCalled()
    expect(mockAddLayer).toHaveBeenCalledTimes(2)
  })

  it('restores the current measurement after a style reload', () => {
    mockGetSource.mockReturnValue({ setData: mockSetData })
    const { result } = renderHook(() => useHarness(true))
    act(() => result.current.addPointAtCenter())
    const geometry = mockSetData.mock.calls.at(-1)?.[0]
    clearMockStyleResources()
    mockAddSource.mockImplementationOnce(() => {
      mockGetSource.mockReturnValue({ setData: mockSetData })
    })
    mockAddLayer.mockClear()
    mockSetData.mockClear()

    act(() => triggerMapEvent('style.load'))

    expect(mockAddLayer).toHaveBeenCalledTimes(2)
    expect(mockAddSource).toHaveBeenLastCalledWith('ebl-measurement', {
      type: 'geojson',
      data: geometry,
    })
    expect(mockSetData).not.toHaveBeenCalled()
    expect(result.current.pointCount).toBe(1)
  })

  it('adds clicked positions and exposes a center-point keyboard alternative', () => {
    mockGetSource.mockReturnValue({ setData: mockSetData })
    const { result } = renderHook(() => useHarness(true))

    act(() => {
      triggerMapEvent('click', {
        point: { x: 10, y: 20 },
        lngLat: { lng: 44, lat: 33 },
      })
      result.current.addPointAtCenter()
    })

    expect(result.current.pointCount).toBe(2)
    expect(mockSetData).toHaveBeenLastCalledWith(
      expect.objectContaining({
        features: expect.arrayContaining([
          expect.objectContaining({
            geometry: { type: 'Point', coordinates: [44, 33] },
          }),
          expect.objectContaining({
            geometry: { type: 'Point', coordinates: [43.25, 35.45] },
          }),
        ]),
      }),
    )
  })

  it('renders the latest points when a delayed style becomes ready', () => {
    deferMapLoad()
    const { result } = renderHook(() => useHarness(true))

    act(() => {
      triggerMapEvent('click', {
        point: { x: 1, y: 2 },
        lngLat: { lng: 43, lat: 35 },
      })
    })
    expect(result.current.pointCount).toBe(1)
    expect(mockAddSource).not.toHaveBeenCalled()

    act(() => triggerMapEvent('style.load'))

    expect(mockAddSource).toHaveBeenCalledWith('ebl-measurement', {
      type: 'geojson',
      data: expect.objectContaining({ features: [expect.any(Object)] }),
    })
    expect(mockSetData).not.toHaveBeenCalled()
  })

  it('ignores measurement shortcuts in editable controls', () => {
    const { result } = renderHook(() => useHarness(true))
    act(() => result.current.addPointAtCenter())
    const input = document.createElement('input')
    document.body.append(input)

    act(() => {
      input.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Backspace',
          bubbles: true,
          cancelable: true,
        }),
      )
    })

    expect(result.current.pointCount).toBe(1)
    input.remove()
  })

  it('consumes Backspace and Escape only when a point can change', () => {
    const { result } = renderHook(() => useHarness(true))
    act(() => result.current.addPointAtCenter())
    const backspace = new KeyboardEvent('keydown', {
      key: 'Backspace',
      cancelable: true,
    })

    act(() => mockCanvas.dispatchEvent(backspace))

    expect(backspace.defaultPrevented).toBe(true)
    expect(result.current.pointCount).toBe(0)
    const emptyBackspace = new KeyboardEvent('keydown', {
      key: 'Backspace',
      cancelable: true,
    })
    act(() => mockCanvas.dispatchEvent(emptyBackspace))
    expect(emptyBackspace.defaultPrevented).toBe(false)
    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      cancelable: true,
    })
    act(() => mockCanvas.dispatchEvent(escape))
    expect(escape.defaultPrevented).toBe(false)
  })

  it('caps points and accepts another after undo', () => {
    const { result } = renderHook(() => useHarness(true))

    act(() => {
      for (let index = 0; index <= MAX_MEASUREMENT_POINTS; index += 1) {
        triggerMapEvent('click', {
          point: { x: index, y: index },
          lngLat: { lng: index, lat: 0 },
        })
      }
    })

    expect(result.current.pointCount).toBe(MAX_MEASUREMENT_POINTS)
    expect(result.current.isAtPointLimit).toBe(true)
    act(() => result.current.removeLastPoint())
    expect(result.current.isAtPointLimit).toBe(false)
    act(() => result.current.addPointAtCenter())
    expect(result.current.pointCount).toBe(MAX_MEASUREMENT_POINTS)
  })

  it('preserves the draft when deactivated and resumes it on reactivation', () => {
    const { result, rerender } = renderHook(
      ({ active }) => useHarness(active),
      { initialProps: { active: true } },
    )
    act(() => result.current.addPointAtCenter())

    rerender({ active: false })

    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      cancelable: true,
    })
    act(() => result.current.handleKeyDown(escape))
    expect(escape.defaultPrevented).toBe(false)
    act(() =>
      mockCanvas.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })),
    )
    expect(result.current.pointCount).toBe(1)
    rerender({ active: true })
    expect(result.current.pointCount).toBe(1)
  })

  it('does not touch a map after its owner disposes it', () => {
    rejectDisposedMapAccess()

    const { unmount } = render(<OwnerTeardownHarness />)

    expect(unmount).not.toThrow()
    expect(mockRemove).toHaveBeenCalled()
  })
})
