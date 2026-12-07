import { useCallback, useState } from 'react'
import SignService from 'signs/application/SignService'
import Sign, { MesZlKap2Content } from 'signs/domain/Sign'
import useRequestState, { RequestState } from 'common/hooks/useRequestState'

type Kap2Request = RequestState<MesZlKap2Content>

export type MesZlKap2State =
  | Exclude<Kap2Request, { status: 'error' }>
  | { readonly status: 'error'; readonly retry?: () => void }

export function hasKap2Content(state: MesZlKap2State): boolean {
  return state.status === 'loaded'
    ? state.data.entries.length > 0 || state.data.appendix.length > 0
    : state.status === 'loading' || state.status === 'error'
}

function isShown(
  state: Kap2Request,
  hasMesZlNumber: boolean,
  isRetrying: boolean,
): boolean {
  return hasMesZlNumber || state.status !== 'loading' || isRetrying
}

async function findKap2Content(
  sign: Sign,
  signService: SignService,
  signal: AbortSignal,
): Promise<MesZlKap2Content> {
  const [entries, appendix] = await Promise.all([
    sign.mesZlNumbers.length > 0
      ? signService.findMesZlKap2(sign.name, signal)
      : [],
    signService.findMesZlAnhang2(sign.name, signal),
  ])
  return { entries, appendix }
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
    (signal) => findKap2Content(sign, signService, signal),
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
