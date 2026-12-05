import { useCallback, useState } from 'react'
import SignService from 'signs/application/SignService'
import Sign, { MesZlKap2Entry } from 'signs/domain/Sign'
import useRequestState, { RequestState } from 'common/hooks/useRequestState'

type Kap2Request = RequestState<readonly MesZlKap2Entry[]>

export type MesZlKap2State =
  | Exclude<Kap2Request, { status: 'error' }>
  | { readonly status: 'error'; readonly retry?: () => void }

function isShown(
  state: Kap2Request,
  hasMesZlNumber: boolean,
  isRetrying: boolean,
): boolean {
  return hasMesZlNumber || state.status !== 'loading' || isRetrying
}

export default function useMesZlKap2(
  sign: Sign,
  signService: SignService,
  allowed: boolean,
): MesZlKap2State {
  const [attempt, setAttempt] = useState({ signName: '', count: 0 })
  const count = attempt.signName === sign.name ? attempt.count : 0
  const state = useRequestState(
    allowed ? `${count}:${sign.name}` : null,
    (signal) => signService.findMesZlKap2(sign.name, signal),
  )
  const retry = useCallback(
    () => setAttempt({ signName: sign.name, count: count + 1 }),
    [sign.name, count],
  )
  if (!isShown(state, sign.mesZlNumbers.length > 0, count > 0)) {
    return { status: 'unavailable' }
  }
  return state.status === 'error' ? { status: 'error', retry } : state
}
