import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { mapSiteName } from 'fragmentarium/domain/mapSites'
import MapInspectorTabs, { type InspectorTab } from 'map/ui/MapInspectorTabs'
import MapInspectorEvidence from 'map/ui/MapInspectorEvidence'
import type { MapFindspotRegistry } from 'map/ui/useMapFindspotRegistry'
import {
  type MapResearchFilters,
  mapResearchCohort,
} from 'fragmentarium/domain/mapResearchFilters'
import MapResearchSummaryActions from 'map/ui/MapResearchSummaryActions'
import { polygonResearchMarkdown } from 'map/domain/mapResearchSummaryText'
import { visualizationModeLabel } from 'map/ui/MapVisualizationControl'
import type { MapVisualizationMode } from 'map/domain/mapChoroplethScale'
import { buildFindspotFragmentSearchLink } from 'map/domain/mapLinks'
import { findspotLabel } from 'map/domain/findspotLabel'
import {
  countLabel,
  mappedAreaLabel,
} from 'map/domain/mapResearchLabels'
import {
  derivePolygonResearchSummary,
  type PolygonResearchSummary,
} from 'map/domain/mapResearchSummary'
import type { ExcavationPolygon } from 'map/domain/excavationPolygonIndex'
import type { PolygonFindspotSummary } from 'fragmentarium/domain/findspotMapData'
import type { FragmentMapDataStatus } from 'map/domain/useFragmentMapData'

interface Props {
  readonly polygon: ExcavationPolygon
  readonly summary: PolygonFindspotSummary | undefined
  readonly visualizationMode: MapVisualizationMode
  readonly siteFilter: string
  readonly status: FragmentMapDataStatus
  readonly researchFilters?: MapResearchFilters
  readonly findspotRegistry?: MapFindspotRegistry
  readonly onRequestRegistry?: () => void
}

function hasLoaded(status: FragmentMapDataStatus): boolean {
  return status === 'loaded-with-mappings' || status === 'loaded-empty'
}

function linkedDataMessage(
  status: FragmentMapDataStatus,
  research: PolygonResearchSummary,
): string {
  if (status === 'loaded-with-mappings' || status === 'loaded-empty') {
    return `${countLabel(
      research.accessibleFragmentCount,
      'accessible tablet',
    )} across ${countLabel(research.mappedFindspotCount, 'findspot')}.`
  }

  return {
    'not-configured': 'Linked tablet data is not configured for this site.',
    loading: 'Loading linked tablet data…',
    error: 'Linked tablet data is unavailable right now.',
    incompatible: 'Linked tablet data is incompatible with this map.',
  }[status]
}

function LinkedDataStatus({
  status,
  research,
}: {
  status: FragmentMapDataStatus
  research: PolygonResearchSummary
}): JSX.Element | null {
  return hasLoaded(status) ? null : <p>{linkedDataMessage(status, research)}</p>
}

function OverviewTab({
  research,
  status,
  cohort,
}: {
  research: PolygonResearchSummary
  status: FragmentMapDataStatus
  cohort?: string
}): JSX.Element {
  return (
    <>
      <dl className="map-inspector__facts">
        {cohort && (
          <>
            <dt>Research cohort</dt>
            <dd>{cohort}</dd>
          </>
        )}
        {research.areaSquareKm !== null ? (
          <>
            <dt>Mapped area</dt>
            <dd>{mappedAreaLabel(research.areaSquareKm)}</dd>
          </>
        ) : null}
        {hasLoaded(status) ? (
          <>
            <dt>Mapped findspots</dt>
            <dd>{countLabel(research.mappedFindspotCount, 'findspot')}</dd>
            <dt>
              {cohort ? 'Matching accessible records' : 'Accessible tablets'}
            </dt>
            <dd>
              {countLabel(research.accessibleFragmentCount, cohort ? 'record' : 'tablet')}
            </dd>
          </>
        ) : null}
      </dl>
      <LinkedDataStatus status={status} research={research} />
    </>
  )
}

function FindspotsTab({
  research,
  status,
  expandedCount,
  onExpand,
  researchFilters,
}: {
  research: PolygonResearchSummary
  status: FragmentMapDataStatus
  expandedCount: number
  onExpand: () => void
  researchFilters?: MapResearchFilters
}): JSX.Element {
  if (!hasLoaded(status)) {
    return <LinkedDataStatus status={status} research={research} />
  }
  if (research.findspots.length === 0) {
    return <p>No tablets are linked to this excavation area.</p>
  }
  const visible = research.findspots.slice(0, expandedCount)
  return (
    <>
      <ul className="map-inspector__findspots">
        {visible.map((findspot) => (
          <li key={findspot.findspotId}>
            <Link to={buildFindspotFragmentSearchLink(findspot.findspotId, researchFilters)}>
              {findspotLabel(findspot)}
            </Link>{' '}
            ({countLabel(findspot.accessibleFragmentCount, 'tablet')})
          </li>
        ))}
      </ul>
      {expandedCount < research.findspots.length ? (
        <button type="button" onClick={onExpand}>
          Show all {research.findspots.length}
        </button>
      ) : null}
    </>
  )
}

export default function MapInspector({
  polygon,
  summary,
  status,
  visualizationMode,
  siteFilter,
  researchFilters,
  findspotRegistry = 'unavailable',
  onRequestRegistry,
}: Props): JSX.Element {
  const [expandedCount, setExpandedCount] = useState(10)
  const research = derivePolygonResearchSummary({
    polygonId: polygon.polygonId,
    polygon,
    summary,
    siteName: mapSiteName(polygon.siteId),
  })

  const tabs: readonly InspectorTab[] = [
    {
      id: 'overview',
      label: 'Overview',
      render: () => (
        <OverviewTab
          research={research}
          status={status}
          cohort={researchFilters && mapResearchCohort(researchFilters)}
        />
      ),
    },
    {
      id: 'evidence',
      label: 'Evidence',
      render: () =>
        hasLoaded(status) ? (
          <MapInspectorEvidence
            research={research}
            areaLabel={polygon.name}
            registry={findspotRegistry}
            onRequestRegistry={onRequestRegistry}
          />
        ) : (
          <LinkedDataStatus status={status} research={research} />
        ),
    },
    {
      id: 'findspots',
      label: 'Findspots',
      render: () => (
        <FindspotsTab
          research={research}
          status={status}
          expandedCount={expandedCount}
          onExpand={() => setExpandedCount(research.findspots.length)}
          researchFilters={researchFilters}
        />
      ),
    },
  ]

  return (
    <div className="map-inspector">
      <p
        className="visually-hidden"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {linkedDataMessage(status, research)}
      </p>
      <MapInspectorTabs tabs={tabs} label="Excavation area detail" />
      {hasLoaded(status) ? (
        <MapResearchSummaryActions
          title={`${research.displayName} — ${research.siteName}`}
          selectionKey={`${research.siteId}:${research.polygonId}`}
          buildSummary={() => {
            const generatedAt = new Date().toISOString()
            return {
              generatedAt,
              markdown: polygonResearchMarkdown(research, {
                visualizationLabel: visualizationModeLabel(visualizationMode),
                siteFilter,
                researchFilters,
                shareUrl: window.location.href,
                generatedAt,
              }),
            }
          }}
        />
      ) : null}
    </div>
  )
}
