import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import ConcurrencyLimiter from 'common/utils/ConcurrencyLimiter'
import { SignImageAccess } from 'signs/ui/display/signImageAccess'
import Accordion from 'react-bootstrap/Accordion'
import SignService from 'signs/application/SignService'
import PagedSignImages from 'signs/ui/display/PagedSignImages'
import {
  CroppedAnnotation,
  SignImagePage,
} from 'signs/domain/CroppedAnnotation'
import { periodFromAbbreviation } from 'common/utils/period'
import PeriodPreview from 'signs/ui/display/PeriodPreview'
import VariantGroup from 'signs/ui/display/VariantGroup'
import loadClusterAnnotations from 'signs/ui/display/loadClusterAnnotations'
import {
  sortGroupsByClusterRank,
  sortVariants,
} from 'signs/ui/display/signImageGrouping'

type ClusterPages = Map<string, SignImagePage | null>

type PeriodSource = {
  signService: SignService
  signName: string
  scriptAbbr: string
}

type ActivePeriod = {
  signal: AbortSignal
  limiter: ConcurrencyLimiter
  requested: Set<string>
}

function useActivePeriod(
  expanded: boolean,
  source: PeriodSource,
): React.MutableRefObject<ActivePeriod | undefined> {
  const active = useRef<ActivePeriod>()
  useLayoutEffect(() => {
    if (!expanded) return
    const controller = new AbortController()
    active.current = {
      signal: controller.signal,
      limiter: new ConcurrencyLimiter(4),
      requested: new Set(),
    }
    return () => {
      controller.abort()
      active.current = undefined
    }
  }, [expanded, source])
  return active
}

function mergePages(
  current: ClusterPages,
  ids: string[],
  results: Map<string, SignImagePage>,
): ClusterPages {
  const next = new Map(current)
  for (const id of ids) next.set(id, results.get(id) ?? null)
  return next
}

function useClusterPages({
  expanded,
  clusterIds,
  signService,
  signName,
  scriptAbbr,
}: PeriodSource & { expanded: boolean; clusterIds: string[] }): ClusterPages {
  const deny = React.useContext(SignImageAccess)
  const [pages, setPages] = useState<ClusterPages>(() => new Map())
  const source = React.useMemo(
    () => ({ signService, signName, scriptAbbr, deny }),
    [signService, signName, scriptAbbr, deny],
  )
  const active = useActivePeriod(expanded, source)

  useLayoutEffect(() => setPages(new Map()), [source])
  useLayoutEffect(() => {
    if (!expanded)
      setPages((current) => new Map([...current].filter(([, page]) => page)))
  }, [expanded])

  useEffect(() => {
    if (!active.current) return
    const { signal, limiter, requested } = active.current
    const ids = clusterIds.filter((id) => !pages.has(id) && !requested.has(id))
    if (!ids.length) return
    for (const id of ids) requested.add(id)
    loadClusterAnnotations({
      ...source,
      clusterIds: ids,
      signal,
      limiter,
    }).then(
      (result) => {
        if (!signal.aborted)
          setPages((current) => mergePages(current, ids, result))
      },
      () => {
        if (!signal.aborted) deny?.()
      },
    )
  }, [active, deny, expanded, clusterIds, pages, source])

  return pages
}

export default function PeriodAccordion({
  eventKey,
  activePeriod,
  setActivePeriod,
  scriptAbbr,
  croppedAnnotations,
  signService,
  signName,
}: {
  eventKey: string
  activePeriod: string | null
  setActivePeriod: React.Dispatch<React.SetStateAction<string | null>>
  scriptAbbr: string
  croppedAnnotations: CroppedAnnotation[]
  signService: SignService
  signName: string
}): JSX.Element {
  const { sortedGroups, clusterIds } = React.useMemo(() => {
    const groups = sortGroupsByClusterRank(croppedAnnotations)
    const ids = groups.map(([id]) => id).filter((id) => id !== 'no-cluster')
    return { sortedGroups: groups, clusterIds: ids }
  }, [croppedAnnotations])
  const expanded = activePeriod === eventKey
  const pages = useClusterPages({
    expanded,
    clusterIds,
    signService,
    signName,
    scriptAbbr,
  })
  const hasLoadFailures = Array.from(pages.values()).includes(null)
  let script = 'Unclassified'
  if (scriptAbbr !== '') {
    const stage = periodFromAbbreviation(scriptAbbr)
    script = `${stage.name} ${stage.description}`
  }

  return (
    <Accordion activeKey={activePeriod}>
      <Accordion.Item eventKey={eventKey}>
        <Accordion.Header
          onClick={() => {
            setActivePeriod((current) =>
              current === eventKey ? null : eventKey,
            )
          }}
        >
          <span className="sign-images__period-title">{script}</span>
          <PeriodPreview annotations={croppedAnnotations} />
        </Accordion.Header>

        <Accordion.Body>
          {hasLoadFailures && (
            <div className="text-warning mb-3">
              Some variants could not be loaded. Showing available previews for
              the affected clusters.
            </div>
          )}
          {sortedGroups.map(([clusterId, group]) => {
            const renderGroup = (items: CroppedAnnotation[]): JSX.Element => (
              <VariantGroup
                form={
                  clusterId === 'no-cluster'
                    ? 'Ungrouped instances'
                    : group[0].pcaClustering?.form || 'Unknown form'
                }
                centroid={
                  items.find(
                    (annotation) => annotation.pcaClustering?.isCentroid,
                  ) ??
                  group.find(
                    (annotation) => annotation.pcaClustering?.isCentroid,
                  )
                }
                variants={sortVariants(
                  items.filter(
                    (annotation) => !annotation.pcaClustering?.isCentroid,
                  ),
                )}
              />
            )
            const page = pages.get(clusterId)
            return page ? (
              <PagedSignImages first={page} itemName="variant" key={clusterId}>
                {renderGroup}
              </PagedSignImages>
            ) : (
              <React.Fragment key={clusterId}>
                {renderGroup(group)}
              </React.Fragment>
            )
          })}
        </Accordion.Body>
      </Accordion.Item>
    </Accordion>
  )
}
