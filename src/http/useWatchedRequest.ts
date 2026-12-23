import { useEffect, useRef } from 'react'

type Request = {
  values: readonly unknown[]
  controller: AbortController
}

function unchanged(
  previous: readonly unknown[],
  next: readonly unknown[],
): boolean {
  return (
    previous.length === next.length &&
    next.every((value, index) => Object.is(value, previous[index]))
  )
}

export default function useWatchedRequest(
  values: readonly unknown[],
  start: (signal: AbortSignal) => void,
): void {
  const active = useRef<Request>()

  useEffect(
    () => () => {
      active.current?.controller.abort()
      active.current = undefined
    },
    [],
  )

  useEffect(() => {
    const previous = active.current
    if (previous && unchanged(previous.values, values)) return

    previous?.controller.abort()
    const controller = new AbortController()
    active.current = { values, controller }
    start(controller.signal)
  })
}
