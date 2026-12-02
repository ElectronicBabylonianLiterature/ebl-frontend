import React from 'react'
import { act } from '@testing-library/react'
import {
  deferMapLoad,
  makeProvenance,
  mockAddSource,
  mockFitBounds,
  mockOn,
  resetMapMocks,
  setWorkerUrl,
  triggerMapEvent,
} from 'map/ui/MapTab.testSupport'
import maplibreWorkerUrlStub from 'map/testSupport/maplibreWorkerUrlStub'
import {
  HookHarness,
  renderHarness,
} from 'map/maplibre/useFindspotMap.testSupport'

import { MAP_STYLE_LOAD_EVENT } from 'map/maplibre/mapLayers'

jest.mock('maplibre-gl')

describe('useFindspotMap', () => {
  beforeEach(resetMapMocks)

  it('points maplibre at its bundled worker before creating the map', () => {
    renderHarness(<HookHarness provenances={[makeProvenance()]} />)

    expect(setWorkerUrl).toHaveBeenCalledWith(maplibreWorkerUrlStub)
  })

  it('does not initialize a map before data is ready', () => {
    renderHarness(<HookHarness provenances={null} />)

    expect(mockOn).not.toHaveBeenCalled()
  })

  it('does not initialize a map without a container', () => {
    renderHarness(
      <HookHarness withContainer={false} provenances={[makeProvenance()]} />,
    )

    expect(mockOn).not.toHaveBeenCalled()
  })

  it('adds the findspot layers once the style loads without waiting for basemap tiles', () => {
    deferMapLoad()
    renderHarness(<HookHarness provenances={[makeProvenance()]} />)

    act(() => {
      triggerMapEvent(MAP_STYLE_LOAD_EVENT)
    })

    expect(mockAddSource).toHaveBeenCalledTimes(1)
    expect(mockOn).not.toHaveBeenCalledWith('load', expect.any(Function))
  })

  it('does not initialize a source when the data is gone before the style loads', () => {
    deferMapLoad()
    const { rerender } = renderHarness(
      <HookHarness provenances={[makeProvenance()]} />,
    )

    rerender(<HookHarness provenances={null} />)
    act(() => {
      triggerMapEvent(MAP_STYLE_LOAD_EVENT)
    })

    expect(mockAddSource).not.toHaveBeenCalled()
  })

  it('does not override a reset camera when the style loads later', () => {
    deferMapLoad()
    const { rerender } = renderHarness(
      <HookHarness provenances={[makeProvenance()]} cameraResetVersion={0} />,
    )

    rerender(
      <HookHarness provenances={[makeProvenance()]} cameraResetVersion={1} />,
    )
    act(() => {
      triggerMapEvent(MAP_STYLE_LOAD_EVENT)
    })

    expect(mockAddSource).toHaveBeenCalled()
    expect(mockFitBounds).not.toHaveBeenCalled()
  })

  it('still fits initial data after a click on the unloaded blank canvas', () => {
    deferMapLoad()
    renderHarness(<HookHarness provenances={[makeProvenance()]} />)
    act(() => triggerMapEvent('click', { point: { x: 10, y: 20 } }))
    act(() => triggerMapEvent(MAP_STYLE_LOAD_EVENT))
    expect(mockFitBounds).toHaveBeenCalledTimes(1)
  })

  it('fits a newly created map even when the previous map had a camera owner', () => {
    const provenances = [makeProvenance()]
    const { rerender } = renderHarness(
      <HookHarness provenances={provenances} cameraResetVersion={0} />,
    )
    rerender(<HookHarness provenances={provenances} cameraResetVersion={1} />)
    mockFitBounds.mockClear()
    rerender(
      <HookHarness
        provenances={provenances}
        cameraResetVersion={1}
        onMapBackgroundErrorChange={() => undefined}
      />,
    )
    expect(mockFitBounds).toHaveBeenCalledTimes(1)
  })

  it('fits a newer filter applied after reset but before style load', () => {
    deferMapLoad()
    const { rerender } = renderHarness(
      <HookHarness provenances={[makeProvenance()]} cameraResetVersion={0} />,
    )

    rerender(
      <HookHarness
        provenances={[makeProvenance({ id: 'all' })]}
        cameraResetVersion={1}
      />,
    )
    rerender(
      <HookHarness
        provenances={[makeProvenance({ id: 'later-filter' })]}
        cameraResetVersion={1}
      />,
    )
    act(() => {
      triggerMapEvent(MAP_STYLE_LOAD_EVENT)
    })

    expect(mockFitBounds).toHaveBeenCalledTimes(1)
  })
})
