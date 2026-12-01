import React from 'react'
import { act } from '@testing-library/react'
import {
  deferMapLoad,
  failMapConstruction,
  makeProvenance,
  mockAddSource,
  mockCaptureException,
  mockOn,
  mockSetStyle,
  mockGetStyle,
  resetMapMocks,
  triggerMapEvent,
} from 'map/ui/MapTab.testSupport'
import {
  HookHarness,
  renderHarness,
} from 'map/maplibre/useFindspotMap.testSupport'

jest.mock('maplibre-gl')

describe('useFindspotMap errors', () => {
  beforeEach(resetMapMocks)

  it('does not require an error callback', () => {
    renderHarness(<HookHarness provenances={[makeProvenance()]} />)

    expect(() => {
      triggerMapEvent('error', {
        error: {
          url: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
          message: 'AJAXError: Not Found (404)',
        },
      })
    }).not.toThrow()
  })

  it('reports a construction failure and signals a background error', () => {
    const onMapBackgroundErrorChange = jest.fn()
    failMapConstruction(new Error('Failed to initialize WebGL'))

    expect(() =>
      renderHarness(
        <HookHarness
          provenances={[makeProvenance()]}
          onMapBackgroundErrorChange={onMapBackgroundErrorChange}
        />,
      ),
    ).not.toThrow()

    expect(onMapBackgroundErrorChange).toHaveBeenCalledWith(true)
    expect(mockCaptureException).toHaveBeenCalledWith(
      new Error('Failed to initialize WebGL'),
    )
    expect(mockOn).not.toHaveBeenCalled()
  })

  it('reports a source or layer error through the error reporter', () => {
    renderHarness(<HookHarness provenances={[makeProvenance()]} />)

    triggerMapEvent('error', {
      error: { message: 'Invalid GeoJSON' },
      sourceId: 'ebl-findspots',
    })

    expect(mockCaptureException).toHaveBeenCalledWith(
      new Error('Invalid GeoJSON'),
    )
  })

  it('does not report a recoverable tile miss', () => {
    renderHarness(<HookHarness provenances={[makeProvenance()]} />)

    triggerMapEvent('error', {
      error: { message: 'Not Found' },
      sourceId: 'ebl-findspots',
      tile: {},
    })

    expect(mockCaptureException).not.toHaveBeenCalled()
  })
})

it('keeps markers operational on a plain canvas when the background style fails', () => {
  resetMapMocks()
  deferMapLoad()
  const onMapBackgroundErrorChange = jest.fn()
  renderHarness(
    <HookHarness
      provenances={[makeProvenance()]}
      onMapBackgroundErrorChange={onMapBackgroundErrorChange}
    />,
  )
  act(() =>
    triggerMapEvent('error', {
      error: {
        url: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
        message: 'offline',
      },
    }),
  )
  expect(mockSetStyle).toHaveBeenCalledWith(
    expect.objectContaining({ version: 8, sources: {} }),
  )
  mockGetStyle.mockReturnValue({ metadata: { 'ebl:fallback': true } })
  const onStyleLoad = mockOn.mock.calls.find(
    ([event]) => event === 'style.load',
  )?.[1]
  act(() => onStyleLoad())
  expect(mockAddSource).toHaveBeenCalledWith(
    'ebl-findspots',
    expect.any(Object),
  )
  expect(onMapBackgroundErrorChange).toHaveBeenLastCalledWith(true)
  act(() =>
    triggerMapEvent('error', {
      error: {
        url: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
      },
    }),
  )
  expect(mockSetStyle).toHaveBeenCalledTimes(1)
})

it('can install a fallback background without a status callback', () => {
  resetMapMocks()
  deferMapLoad()
  renderHarness(<HookHarness provenances={[makeProvenance()]} />)
  expect(() =>
    act(() =>
      triggerMapEvent('error', {
        error: {
          url: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
        },
      }),
    ),
  ).not.toThrow()
  expect(mockSetStyle).toHaveBeenCalledTimes(1)
})
