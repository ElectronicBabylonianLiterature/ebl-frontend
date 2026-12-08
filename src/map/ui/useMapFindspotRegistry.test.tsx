import { renderHook, waitFor } from '@testing-library/react'
import useMapFindspotRegistry from 'map/ui/useMapFindspotRegistry'

it('loads on demand and can retry a failed context request', async () => {
  const service = {
    fetchFindspots: jest
      .fn()
      .mockRejectedValueOnce(new Error('Unavailable'))
      .mockResolvedValue([]),
  }
  const { result, rerender } = renderHook(
    ({ request }) => useMapFindspotRegistry(service, request),
    { initialProps: { request: 0 } },
  )
  expect(service.fetchFindspots).not.toHaveBeenCalled()
  rerender({ request: 1 })
  await waitFor(() => expect(result.current).toBe('unavailable'))
  rerender({ request: 2 })
  expect(result.current).toBe('loading')
  await waitFor(() => expect(result.current).toEqual(new Map()))
  expect(service.fetchFindspots).toHaveBeenCalledTimes(2)
})
