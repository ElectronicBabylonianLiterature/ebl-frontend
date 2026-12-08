import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { MesZlChapter, isMesZlChapter } from 'signs/ui/display/mesZlChapter'

export interface MesZlCitation {
  readonly chapter: MesZlChapter
  readonly index: number
  readonly href: string
}

export interface MesZlLocationState {
  readonly mesZlChapter?: MesZlChapter
  readonly mesZlCitation?: MesZlCitation
}

function stateRecord(state: unknown): Readonly<Record<string, unknown>> {
  return typeof state === 'object' && state !== null
    ? (state as Record<string, unknown>)
    : {}
}

function parseCitation(value: unknown): MesZlCitation | null {
  const { chapter, index, href } = stateRecord(value)
  return isMesZlChapter(chapter) &&
    typeof index === 'number' &&
    typeof href === 'string'
    ? { chapter, index, href }
    : null
}

export default function useMesZlLocationState(): {
  readonly chapter: MesZlChapter | null
  readonly citation: MesZlCitation | null
  readonly locationKey: string
  readonly remember: (patch: MesZlLocationState) => void
} {
  const location = useLocation()
  const navigate = useNavigate()
  const state = stateRecord(location.state)
  const remember = useCallback(
    (patch: MesZlLocationState): void => {
      navigate(
        {
          pathname: location.pathname,
          search: location.search,
          hash: location.hash,
        },
        { replace: true, state: { ...stateRecord(location.state), ...patch } },
      )
    },
    [
      navigate,
      location.pathname,
      location.search,
      location.hash,
      location.state,
    ],
  )
  return {
    chapter: isMesZlChapter(state.mesZlChapter) ? state.mesZlChapter : null,
    citation: parseCitation(state.mesZlCitation),
    locationKey: location.key,
    remember,
  }
}
