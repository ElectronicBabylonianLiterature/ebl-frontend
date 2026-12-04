import SignService from 'signs/application/SignService'
import Sign, { MesZlKap2Entry } from 'signs/domain/Sign'
import useRequestState, { RequestState } from 'common/hooks/useRequestState'

export type MesZlKap2State = RequestState<readonly MesZlKap2Entry[]>

export default function useMesZlKap2(
  sign: Sign,
  signService: SignService,
  allowed: boolean,
): MesZlKap2State {
  const state = useRequestState(allowed ? sign.name : null, (signal) =>
    signService.findMesZlKap2(sign.name, signal),
  )
  // A sign without a MesZL number can still have paragraphs of the 2. Anhang.
  // Show them once they are there, but do not announce a section that is
  // usually empty while it loads or if it fails.
  return sign.mesZlNumbers.length > 0 || state.status === 'loaded'
    ? state
    : { status: 'unavailable' }
}
