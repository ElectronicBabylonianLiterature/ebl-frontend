import React from 'react'
import type { ProvenanceRecord } from 'fragmentarium/domain/Provenance'
import {
  type ExcavationPolygonIndex,
  type ExcavationPolygon,
  findExcavationPolygon,
} from 'map/domain/excavationPolygonIndex'
import MapResearchInspector from 'map/ui/MapResearchInspector'
import type useMapResearchSelection from 'map/ui/useMapResearchSelection'

export default function MapSelectionInspector({
  research,
  provenances,
  polygonIndex,
  renderAreaDetails,
  showOverlayContext,
}: {
  readonly research: ReturnType<typeof useMapResearchSelection>
  readonly provenances: readonly ProvenanceRecord[]
  readonly polygonIndex: ExcavationPolygonIndex
  readonly renderAreaDetails?: (polygon: ExcavationPolygon) => React.ReactNode
  readonly showOverlayContext?: boolean
}): JSX.Element | null {
  const { selection, selectedSiteId, selectedAreaId, close, focusInspector } =
    research
  const polygon = selectedAreaId
    ? findExcavationPolygon(polygonIndex, selectedAreaId)
    : undefined
  return (
    <>
      <span role="status" className="visually-hidden">
        {!focusInspector && polygon
          ? `Showing details for ${polygon.name ?? 'the selected excavation area'}.`
          : ''}
      </span>
      {selection ? (
        <MapResearchInspector
          selectionId={`${selection.kind}:${selection.id}`}
          provenance={provenances.find(({ id }) => id === selectedSiteId)}
          polygon={polygon ?? undefined}
          focusHeading={focusInspector}
          showOverlayContext={showOverlayContext}
          onClose={close}
        >
          {polygon && renderAreaDetails ? renderAreaDetails(polygon) : null}
        </MapResearchInspector>
      ) : null}
    </>
  )
}
