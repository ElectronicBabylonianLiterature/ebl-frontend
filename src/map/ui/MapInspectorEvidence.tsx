import React, { useId, useRef, useState } from 'react'
import { Button, Form } from 'react-bootstrap'
import type { Findspot } from 'fragmentarium/domain/archaeology'
import { exportPolygonProvenance } from 'map/domain/mapArtifactProvenance'
import { findspotLabel } from 'map/domain/findspotLabel'
import {
  locationPrecisionLabel,
  mappingEvidenceLabel,
} from 'map/domain/mapResearchLabels'
import type {
  FindspotSummary,
  PolygonResearchSummary,
} from 'map/domain/mapResearchSummary'
import MapCompletenessNote from 'map/ui/MapCompletenessNote'
import type { MapFindspotRegistry } from 'map/ui/useMapFindspotRegistry'

interface Props {
  readonly research: PolygonResearchSummary
  readonly areaLabel: string | null
  readonly registry: MapFindspotRegistry
  readonly onRequestRegistry?: () => void
}

function ArchaeologicalFacts({
  mapped,
  details,
}: {
  readonly mapped: FindspotSummary
  readonly details?: Findspot
}): JSX.Element {
  const facts = [
    ['Findspot ID', String(mapped.findspotId)],
    ['Sector', mapped.sector || details?.sector],
    ['Registry area label', mapped.area || details?.area],
    ['Building', mapped.building || details?.building],
    [
      'Building type',
      details?.buildingType?.toLowerCase().replaceAll('_', ' '),
    ],
    ['Room', mapped.room || details?.room],
    ['Level, layer or phase', details?.levelLayerPhase],
    ['Context', details?.context],
    [
      'Context status',
      details &&
        (details.primaryContext === null
          ? 'Unknown'
          : details.primaryContext
            ? 'Primary'
            : 'Secondary'),
    ],
    ['Precision', locationPrecisionLabel(mapped.locationPrecision)],
    ['Mapping method', mappingEvidenceLabel(mapped.matchMethod)],
  ]

  return (
    <dl className="map-inspector__facts map-context-facts">
      {facts.map(([label, value]) =>
        value?.trim() ? (
          <React.Fragment key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </React.Fragment>
        ) : null,
      )}
    </dl>
  )
}

function FindspotContext({
  research,
  registry,
  onRequestRegistry,
}: Omit<Props, 'areaLabel'>): JSX.Element | null {
  const [selectedId, setSelectedId] = useState<number>()
  const [isOpen, setIsOpen] = useState(false)
  const selectId = useId()
  const contextSelect = useRef<HTMLSelectElement>(null)
  const findspots = research.findspots
  const selected =
    findspots.find(({ findspotId }) => findspotId === selectedId) ??
    findspots.find(
      ({ accessibleFragmentCount }) => accessibleFragmentCount > 0,
    ) ??
    findspots[0]
  if (!selected) return null
  const candidate =
    typeof registry === 'string' ? undefined : registry.get(selected.findspotId)
  const details =
    candidate?.site.name === research.siteName ? candidate : undefined

  return (
    <details
      className="map-data-disclosure map-findspot-context"
      onToggle={({ currentTarget }) => {
        setIsOpen(currentTarget.open)
        if (currentTarget.open) onRequestRegistry?.()
      }}
    >
      <summary>Archaeological context</summary>
      {isOpen && (
        <>
          <Form.Group controlId={selectId}>
            <Form.Label>Findspot context</Form.Label>
            <Form.Select
              ref={contextSelect}
              size="sm"
              value={selected.findspotId}
              onChange={({ currentTarget }) =>
                setSelectedId(Number(currentTarget.value))
              }
            >
              {findspots.map((findspot) => (
                <option key={findspot.findspotId} value={findspot.findspotId}>
                  {findspot.findspotId} · {findspotLabel(findspot)}
                </option>
              ))}
            </Form.Select>
          </Form.Group>
          <ArchaeologicalFacts mapped={selected} details={details} />
          {registry === 'loading' && (
            <p role="status">Loading findspot registry details…</p>
          )}
          {registry === 'unavailable' && (
            <p>
              Additional registry details are unavailable.{' '}
              {onRequestRegistry && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline-secondary"
                  onClick={() => {
                    contextSelect.current?.focus()
                    onRequestRegistry()
                  }}
                >
                  Retry context
                </Button>
              )}
            </p>
          )}
          {typeof registry !== 'string' && !details && (
            <p>No additional context is available for this findspot.</p>
          )}
          <p>These details describe the selected findspot record.</p>
        </>
      )}
    </details>
  )
}

export default function MapInspectorEvidence({
  research,
  areaLabel,
  registry,
  onRequestRegistry,
}: Props): JSX.Element {
  const provenance = exportPolygonProvenance(research.siteId)
  return (
    <>
      <dl className="map-inspector__facts map-context-facts">
        <dt>Polygon ID</dt>
        <dd>{research.polygonId}</dd>
        {areaLabel && (
          <>
            <dt>Mapped area label</dt>
            <dd>{areaLabel}</dd>
          </>
        )}
        <dt>Mapping evidence</dt>
        <dd>{mappingEvidenceLabel(research.mappingEvidence)}</dd>
        <dt>Location precision</dt>
        <dd>{locationPrecisionLabel(research.locationPrecision)}</dd>
        {provenance.mappingSourceRevisions.length > 0 && (
          <>
            <dt>Mapping source revisions</dt>
            <dd>{provenance.mappingSourceRevisions.join(', ')}</dd>
          </>
        )}
      </dl>
      <FindspotContext
        research={research}
        registry={registry}
        onRequestRegistry={onRequestRegistry}
      />
      <MapCompletenessNote />
    </>
  )
}
