import { useCallback, useState } from 'react'
import useRequestState, {
  Request,
  RequestState,
} from 'common/hooks/useRequestState'

export type RetryableState<T> =
  | Exclude<RequestState<T>, { status: 'error' }>
  | { readonly status: 'error'; readonly retry?: () => void }

export default function useRetryableRequest<T>(
  key: string | null,
  request: Request<T>,
): { readonly state: RetryableState<T>; readonly isRetrying: boolean } {
  const [attempt, setAttempt] = useState({ key: '', count: 0 })
  const count = attempt.key === key ? attempt.count : 0
  const state = useRequestState(
    key === null ? null : `${count}:${key}`,
    request,
  )
  const retry = useCallback(
    () => setAttempt({ key: key ?? '', count: count + 1 }),
    [key, count],
  )
  return {
    state: state.status === 'error' ? { status: 'error', retry } : state,
    isRetrying: count > 0,
  }
}
