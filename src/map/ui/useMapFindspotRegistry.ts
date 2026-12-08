import { useContext, useEffect, useState } from 'react'
import SessionContext from 'auth/SessionContext'
import type { FindspotService } from 'fragmentarium/application/FindspotService'
import type { Findspot } from 'fragmentarium/domain/archaeology'

export type MapFindspotRegistry =
  | 'loading'
  | 'unavailable'
  | ReadonlyMap<number, Findspot>

export default function useMapFindspotRegistry(
  service: Pick<FindspotService, 'fetchFindspots'> | undefined,
  request: number,
): MapFindspotRegistry {
  const session = useContext(SessionContext)
  const [snapshot, setSnapshot] = useState<{
    readonly service: typeof service
    readonly session: typeof session
    readonly request: number
    readonly registry: MapFindspotRegistry
  }>()

  useEffect(() => {
    if (!request || !service?.fetchFindspots) return
    const controller = new AbortController()
    void service.fetchFindspots(controller.signal).then(
      (findspots) => {
        if (!controller.signal.aborted) {
          setSnapshot({
            service,
            session,
            request,
            registry: new Map(
              findspots.map((findspot) => [findspot.id, findspot]),
            ),
          })
        }
      },
      () => {
        if (!controller.signal.aborted) {
          setSnapshot({ service, session, request, registry: 'unavailable' })
        }
      },
    )
    return () => controller.abort()
  }, [request, service, session])

  if (!service?.fetchFindspots) return 'unavailable'
  return snapshot &&
    snapshot.service === service &&
    snapshot.session === session &&
    snapshot.request === request
    ? snapshot.registry
    : 'loading'
}
