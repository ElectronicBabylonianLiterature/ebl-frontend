import React, { useEffect, useState } from 'react'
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

function useClusterPages({
  expanded,
  croppedAnnotations,
  signService,
  signName,
  scriptAbbr,
}: {
  expanded: boolean
  croppedAnnotations: CroppedAnnotation[]
  signService: SignService
  signName: string
  scriptAbbr: string
}) {
  const deny = React.useContext(SignImageAccess)
  const [pages, setPages] = useState(new Map<string, SignImagePage | null>())
  useEffect(() => {
    if (!expanded) return
    const clusterIds = Array.from(
      new Set(
        croppedAnnotations.flatMap(({ pcaClustering }) =>
          pcaClustering && !pages.has(pcaClustering.clusterId)
            ? [pcaClustering.clusterId]
            : [],
        ),
      ),
    )
    if (!clusterIds.length) return
    const controller = new AbortController()
    loadClusterAnnotations({
      clusterIds,
      signService,
      signName,
      scriptAbbr,
      signal: controller.signal,
    }).then(
      (result) => {
        if (controller.signal.aborted) return
        const updated = new Map(pages)
        for (const id of clusterIds) updated.set(id, result.get(id) ?? null)
        setPages(updated)
      },
      () => {
        if (!controller.signal.aborted) deny?.()
      },
    )
    return () => controller.abort()
  }, [
    deny,
    expanded,
    croppedAnnotations,
    pages,
    scriptAbbr,
    signName,
    signService,
  ])

  return { pages, setPages }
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
  const sortedGroups = sortGroupsByClusterRank(croppedAnnotations)
  const expanded = activePeriod === eventKey
  const { pages, setPages } = useClusterPages({
    expanded,
    croppedAnnotations,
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
            if (!expanded && hasLoadFailures)
              setPages(new Map([...pages].filter(([, page]) => page)))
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
            const renderGroup = (items: CroppedAnnotation[]) => (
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
              <PagedSignImages
                first={page}
                label="Load more variants"
                key={clusterId}
              >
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
