import { StrictMode } from 'react'
import { renderHook } from '@testing-library/react'
import useWatchedRequest from 'http/useWatchedRequest'

it('keeps a request across unrelated renders and uses the latest callback on a change', () => {
  const key = {}
  const first = jest.fn<void, [AbortSignal]>()
  const { rerender, unmount } = renderHook(
    ({ values, start }) => useWatchedRequest(values, start),
    { initialProps: { values: [key, NaN], start: first } },
  )
  const original = first.mock.calls[0][0]
  const latest = jest.fn<void, [AbortSignal]>(() => {
    expect(original.aborted).toBe(true)
  })
  rerender({ values: [key, NaN], start: latest })
  expect(first).toHaveBeenCalledTimes(1)
  expect(latest).not.toHaveBeenCalled()
  expect(original.aborted).toBe(false)

  rerender({ values: [{}, NaN], start: latest })
  expect(latest).toHaveBeenCalledTimes(1)
  const replacement = latest.mock.calls[0][0]
  expect(replacement.aborted).toBe(false)
  unmount()
  expect(replacement.aborted).toBe(true)
})

it('compares the whole watch list when its length changes', () => {
  const start = jest.fn<void, [AbortSignal]>()
  const { rerender } = renderHook(
    (values: number[]) => useWatchedRequest(values, start),
    { initialProps: [1] },
  )
  rerender([1, 2])
  rerender([1])
  expect(start).toHaveBeenCalledTimes(3)
})

it('restarts after Strict Mode replays effect cleanup', () => {
  const start = jest.fn<void, [AbortSignal]>()
  const { unmount } = renderHook(() => useWatchedRequest([], start), {
    wrapper: StrictMode,
  })
  expect(start).toHaveBeenCalledTimes(2)
  expect(start.mock.calls[0][0].aborted).toBe(true)
  expect(start.mock.calls[1][0].aborted).toBe(false)
  unmount()
  expect(start.mock.calls[1][0].aborted).toBe(true)
})
