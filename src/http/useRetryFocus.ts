import { useEffect, useRef } from 'react'
import focusIfUnfocused from 'common/utils/focusIfUnfocused'

export function useRetryFocus(requestKey: string) {
  const target = useRef<string | null>(null)
  useEffect(() => {
    if (target.current !== requestKey) target.current = null
  }, [requestKey])
  return { requestKey, target }
}

export type RetryFocus = ReturnType<typeof useRetryFocus>

export function useRetrySummary<T extends HTMLElement>(
  { requestKey, target }: RetryFocus,
  replacementKey: string | null = null,
) {
  const summary = useRef<T>(null)
  useEffect(() => {
    if (target.current !== requestKey) return
    target.current = replacementKey
    if (replacementKey === null) focusIfUnfocused(summary.current)
  }, [requestKey, target, replacementKey])
  return { ref: summary, tabIndex: -1 }
}
