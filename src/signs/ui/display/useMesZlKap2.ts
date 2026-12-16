import SignService from 'signs/application/SignService'
import Sign, { MesZlKap2Entry } from 'signs/domain/Sign'
import useRetryableRequest, {
  RetryableState,
} from 'signs/ui/display/useRetryableRequest'

export type MesZlKap2Part = RetryableState<readonly MesZlKap2Entry[]>

export interface MesZlKap2State {
  readonly entries: MesZlKap2Part
  readonly appendix: MesZlKap2Part
}

export const noKap2: MesZlKap2State = {
  entries: { status: 'unavailable' },
  appendix: { status: 'unavailable' },
}

export function isPartShown(part: MesZlKap2Part): boolean {
  return part.status === 'loaded'
    ? part.data.length > 0
    : part.status === 'loading' || part.status === 'error'
}

export function hasKap2Content(state: MesZlKap2State): boolean {
  return isPartShown(state.entries) || isPartShown(state.appendix)
}

export default function useMesZlKap2(
  sign: Sign,
  signService: SignService,
  allowed: boolean,
): MesZlKap2State {
  const entries = useRetryableRequest(
    allowed && sign.mesZlNumbers.length > 0 ? sign.name : null,
    (signal) => signService.findMesZlKap2(sign.name, signal),
  )
  const appendix = useRetryableRequest(allowed ? sign.name : null, (signal) =>
    signService.findMesZlAnhang2(sign.name, signal),
  )
  return {
    entries: entries.state,
    appendix:
      appendix.state.status === 'loading' && !appendix.isRetrying
        ? { status: 'unavailable' }
        : appendix.state,
  }
}
