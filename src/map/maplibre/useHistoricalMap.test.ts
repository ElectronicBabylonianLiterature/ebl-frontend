import { act, renderHook } from '@testing-library/react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { decodeHistoricalMaps } from 'map/domain/historicalMaps'
import { EXCAVATION_AREA_FILL_LAYER_ID } from 'map/domain/mapLayerIds'
import { MAP_STYLE_LOAD_EVENT } from 'map/maplibre/mapLayers'
import useHistoricalMap from 'map/maplibre/useHistoricalMap'
import { rawHistoricalMap } from 'map/testSupport/historicalMap.testSupport'
import {
  clearMockStyleResources,
  markLayersAdded,
  mockAddLayer,
  mockAddSource,
  mockFitBounds,
  mockGetStyle,
  mockMapInstance,
  mockRemoveLayer,
  mockRemoveSource,
  mockSetPaintProperty,
  resetMapMocks,
  triggerMapEvent,
} from 'map/testSupport/mapLibreMock'

const [plan, anotherPlan] = decodeHistoricalMaps([
  rawHistoricalMap,
  { ...rawHistoricalMap, id: 'another-plan' },
])
const id = `ebl-historical-map-${plan.id}`
const sourceIds = new Set<string>()
const hasTile = jest.fn()
const isSourceLoaded = jest.fn()
const coveringTiles = jest.fn()
const getRenderableIds = jest.fn()

beforeEach(() => {
  resetMapMocks()
  sourceIds.clear()
  hasTile.mockReturnValue(true)
  coveringTiles.mockReturnValue([{}])
  isSourceLoaded.mockReturnValue(true)
  getRenderableIds.mockReturnValue([])
  mockAddSource.mockImplementation((sourceId: string) => {
    sourceIds.add(sourceId)
  })
  mockRemoveSource.mockImplementation((sourceId: string) => {
    sourceIds.delete(sourceId)
  })
})

function renderLayer() {
  const mapRef: { current: MapLibreMap | null } = {
    current: {
      ...mockMapInstance,
      hasTile,
      isSourceLoaded,
      coveringTiles,
      style: { tileManagers: { [id]: { getRenderableIds } } },
      getSource: (sourceId: string) =>
        sourceIds.has(sourceId) ? { hasTile } : undefined,
    } as unknown as MapLibreMap,
  }
  const claimCamera = jest.fn()
  const view = renderHook(
    ({ selected, opacity }) =>
      useHistoricalMap(mapRef, claimCamera, selected, opacity),
    {
      initialProps: {
        selected: undefined as typeof plan | undefined,
        opacity: 0.7,
      },
    },
  )
  return { ...view, claimCamera, mapRef }
}

it('installs the selected layer below excavation polygons and restores opacity across style reloads', () => {
  markLayersAdded(EXCAVATION_AREA_FILL_LAYER_ID)
  const { result, rerender, claimCamera } = renderLayer()
  expect(mockAddSource).not.toHaveBeenCalled()
  rerender({ selected: plan, opacity: 0.7 })
  expect(claimCamera).toHaveBeenCalledTimes(1)
  expect(mockFitBounds).toHaveBeenCalledWith(plan.bounds, {
    padding: 40,
    maxZoom: plan.maxZoom,
    duration: 0,
  })
  expect(mockAddSource).toHaveBeenCalledWith(
    id,
    expect.objectContaining({ type: 'raster', tiles: [plan.tileUrl] }),
  )
  expect(mockAddLayer).toHaveBeenCalledWith(
    expect.objectContaining({ id }),
    EXCAVATION_AREA_FILL_LAYER_ID,
  )
  rerender({ selected: plan, opacity: 0.35 })
  expect(mockSetPaintProperty).toHaveBeenCalledWith(id, 'raster-opacity', 0.35)
  act(() => result.current.fitToPlan())
  expect(claimCamera).toHaveBeenCalledTimes(2)
  expect(mockFitBounds).toHaveBeenCalledTimes(2)
  expect(mockSetPaintProperty).toHaveBeenCalledTimes(2)
  expect(mockAddSource).toHaveBeenCalledTimes(1)
  act(() => triggerMapEvent(MAP_STYLE_LOAD_EVENT))
  expect(mockAddSource).toHaveBeenCalledTimes(1)
  sourceIds.clear()
  clearMockStyleResources()
  act(() => triggerMapEvent(MAP_STYLE_LOAD_EVENT))
  expect(mockAddLayer).toHaveBeenLastCalledWith(
    expect.objectContaining({ id, paint: { 'raster-opacity': 0.35 } }),
    undefined,
  )
  rerender({ selected: undefined, opacity: 0 })
  expect(mockRemoveLayer).toHaveBeenCalledWith(id)
  expect(mockRemoveSource).toHaveBeenCalledWith(id)
})

it('recognizes silent total failure only after an in-view source settles, and retries with a fresh URL', () => {
  const { result, rerender } = renderLayer()
  rerender({ selected: plan, opacity: 0.7 })
  expect(result.current.isLoadingTiles).toBe(true)
  isSourceLoaded.mockReturnValue(false)
  act(() => triggerMapEvent('idle'))
  expect(result.current.hasError).toBe(false)
  isSourceLoaded.mockReturnValue(true)
  hasTile.mockReturnValue(false)
  act(() => triggerMapEvent('idle'))
  expect(result.current.hasError).toBe(false)
  hasTile.mockReturnValue(true)
  act(() => triggerMapEvent('idle'))
  expect(result.current.hasError).toBe(true)
  expect(result.current.isLoadingTiles).toBe(false)
  act(() => result.current.retry())
  expect(result.current.isLoadingTiles).toBe(true)
  expect(mockAddSource).toHaveBeenLastCalledWith(
    id,
    expect.objectContaining({ tiles: [`${plan.tileUrl}?retry=1`] }),
  )
  const tile = { sourceId: id, coord: {} }
  getRenderableIds.mockReturnValue(['cached-fallback'])
  act(() => {
    triggerMapEvent('sourcedata', tile)
    triggerMapEvent('idle')
  })
  expect(result.current.isLoadingTiles).toBe(false)
  expect(result.current.hasError).toBe(false)
  getRenderableIds.mockReturnValue([])
  act(() => triggerMapEvent('moveend'))
  expect(result.current.hasError).toBe(true)
  hasTile.mockReturnValue(false)
  act(() => {
    triggerMapEvent(MAP_STYLE_LOAD_EVENT)
    triggerMapEvent('sourcedataloading', tile)
    triggerMapEvent('idle')
  })
  expect(result.current.hasError).toBe(false)
  expect(result.current.isLoadingTiles).toBe(false)
  hasTile.mockReturnValue(true)
  isSourceLoaded.mockReturnValue(false)
  act(() => triggerMapEvent('idle'))
  expect(result.current.hasError).toBe(false)
  isSourceLoaded.mockReturnValue(true)
  rerender({ selected: anotherPlan, opacity: 0.7 })
  act(() => triggerMapEvent('sourcedata', tile))
  act(() => triggerMapEvent('idle'))
  expect(result.current.hasError).toBe(true)
  rerender({ selected: anotherPlan, opacity: 0 })
  act(() => triggerMapEvent('idle'))
  expect(result.current.hasError).toBe(false)
})

it('waits for a delayed style and reports installation failure without touching a replaced map', () => {
  const { result, mapRef, rerender } = renderLayer()
  mockGetStyle.mockReturnValue(undefined)
  rerender({ selected: plan, opacity: 0.7 })
  act(() => triggerMapEvent('idle'))
  expect(mockAddSource).not.toHaveBeenCalled()
  mockAddLayer.mockImplementationOnce(() => {
    throw new Error('style changed')
  })
  act(() => triggerMapEvent(MAP_STYLE_LOAD_EVENT))
  expect(result.current.hasError).toBe(true)
  act(() => triggerMapEvent('idle'))
  expect(result.current.hasError).toBe(true)
  mapRef.current = null
  act(() => triggerMapEvent(MAP_STYLE_LOAD_EVENT))
  rerender({ selected: anotherPlan, opacity: 0.7 })
  expect(mockRemoveSource).not.toHaveBeenCalled()
  expect(result.current.hasError).toBe(true)
})

it('drops scheduled checks and tolerates a source already cleared by a style reset', () => {
  jest.useFakeTimers()
  try {
    const { rerender, unmount } = renderLayer()
    rerender({ selected: plan, opacity: 0.7 })
    const tile = { sourceId: id, coord: {} }
    act(() => triggerMapEvent('sourcedataloading', tile))
    sourceIds.clear()
    clearMockStyleResources()
    unmount()
    act(() => jest.runOnlyPendingTimers())
    expect(mockRemoveSource).not.toHaveBeenCalled()
    expect(mockRemoveLayer).not.toHaveBeenCalled()
    expect(isSourceLoaded).not.toHaveBeenCalled()
  } finally {
    jest.useRealTimers()
  }
})

it('checks tile settlement while another map source prevents the global idle event', () => {
  jest.useFakeTimers()
  try {
    const { rerender, result } = renderLayer()
    rerender({ selected: plan, opacity: 0.7 })
    isSourceLoaded.mockReturnValue(false)
    const anotherTile = { sourceId: 'basemap', coord: {} }
    const currentTile = { sourceId: id, coord: {} }
    act(() => triggerMapEvent('sourcedataloading', anotherTile))
    act(() => triggerMapEvent('sourcedataloading', { sourceId: id }))
    act(() => {
      triggerMapEvent('sourcedataloading', currentTile)
      triggerMapEvent('sourcedataloading', currentTile)
      jest.advanceTimersByTime(120)
    })
    expect(result.current.hasError).toBe(false)
    isSourceLoaded.mockReturnValue(true)
    act(() => jest.advanceTimersByTime(120))
    expect(result.current.hasError).toBe(true)
  } finally {
    jest.useRealTimers()
  }
})
