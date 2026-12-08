import React from 'react'
import type { MapResearchFilters } from 'fragmentarium/domain/mapResearchFilters'
import type { ProvenanceRecord } from 'fragmentarium/domain/Provenance'
import {
  type ExcavationPolygon,
  type ExcavationPolygonIndex,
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
  researchFilters,
}: {
  readonly research: ReturnType<typeof useMapResearchSelection>
  readonly provenances: readonly ProvenanceRecord[]
  readonly polygonIndex: ExcavationPolygonIndex
  readonly renderAreaDetails: (polygon: ExcavationPolygon) => React.ReactNode
  readonly showOverlayContext?: boolean
  readonly researchFilters?: MapResearchFilters
}): JSX.Element | null {
  const {
    selection,
    selectedSiteId,
    selectedAreaId,
    selectedAreaIds,
    close,
    focusInspector,
  } = research
  const polygon = selectedAreaId
    ? findExcavationPolygon(polygonIndex, selectedAreaId)
    : undefined
  const polygons = selectedAreaId
    ? []
    : selectedAreaIds
        .map((id) => findExcavationPolygon(polygonIndex, id))
        .filter((area): area is ExcavationPolygon => area !== null)
  const areaGroup =
    polygons.length > 1 && polygons.length === selectedAreaIds.length
      ? polygons
      : undefined
  return (
    <>
      <span role="status" className="visually-hidden">
        {!focusInspector &&
          (areaGroup
            ? `Showing ${areaGroup.length} selected excavation areas.`
            : polygon
              ? `Showing details for ${polygon.name ?? 'the selected excavation area'}.`
              : '')}
      </span>
      {selection ? (
        <MapResearchInspector
          selectionId={`${selection.kind}:${selection.id}`}
          provenance={provenances.find(({ id }) => id === selectedSiteId)}
          polygon={polygon ?? undefined}
          areaGroup={areaGroup}
          focusHeading={focusInspector}
          showOverlayContext={showOverlayContext}
          researchFilters={researchFilters}
          onClose={close}
        >
          {polygon ? renderAreaDetails(polygon) : null}
        </MapResearchInspector>
      ) : null}
    </>
  )
}
