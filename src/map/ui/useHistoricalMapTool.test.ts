import { act, renderHook, waitFor } from '@testing-library/react'
import fetchMock from 'jest-fetch-mock'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import { rawHistoricalMap } from 'map/testSupport/historicalMap.testSupport'
import useHistoricalMapTool from 'map/ui/useHistoricalMapTool'

const previous = process.env.REACT_APP_ENABLE_HISTORICAL_MAPS

beforeEach(() => {
  process.env.REACT_APP_ENABLE_HISTORICAL_MAPS = 'true'
  fetchMock.resetMocks()
})

afterEach(() => {
  if (previous === undefined)
    delete process.env.REACT_APP_ENABLE_HISTORICAL_MAPS
  else process.env.REACT_APP_ENABLE_HISTORICAL_MAPS = previous
})

it.each([200, 404])(
  'ignores a %s response from a superseded catalog request',
  async (status) => {
    const pending = deferred<Response>()
    fetchMock.mockImplementationOnce(() => pending.promise)
    fetchMock.mockResponseOnce(JSON.stringify([rawHistoricalMap]))
    const experience = {
      historicalMap: { id: 'missing-plan' },
      setHistoricalMap: jest.fn(),
    }
    const mapRef = { current: null }
    const claimCamera = jest.fn()
    const { result } = renderHook(() =>
      useHistoricalMapTool(mapRef, claimCamera, experience),
    )
    act(() => result.current.retryCatalog())
    await waitFor(() => expect(result.current.catalogStatus).toBe('ready'))
    await act(async () => {
      pending.resolve(new Response('[]', { status }))
    })
    expect(result.current.maps).toHaveLength(1)
    expect(result.current.requestedMapMissing).toBe(true)
    act(() => result.current.setOpacity(40))
    expect(experience.setHistoricalMap).not.toHaveBeenCalled()
    act(() => result.current.select(result.current.maps[0]))
    expect(experience.setHistoricalMap).toHaveBeenCalledWith({
      id: rawHistoricalMap.id,
    })
  },
)
