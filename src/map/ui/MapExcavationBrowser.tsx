import React from 'react'
import type { ExcavationPolygonIndex } from 'map/domain/excavationPolygonIndex'
import { findMapSite } from 'fragmentarium/domain/mapSites'

interface Props {
  readonly polygonIndex: ExcavationPolygonIndex
  readonly selectedId: string | null
  readonly onSelect: (id: string, trigger: HTMLSelectElement) => void
  readonly overlappingIds?: readonly string[]
}

const OVERLAP_NOTE_ID = 'map-excavation-browser-overlap'

function overlapNames(
  polygonIndex: ExcavationPolygonIndex,
  ids: readonly string[],
): string[] {
  const names = new Map(
    [...polygonIndex.values()]
      .flat()
      .map((polygon) => [polygon.polygonId, polygon.name ?? polygon.polygonId]),
  )
  return ids.map((id) => names.get(id) ?? id)
}

export default function MapExcavationBrowser({
  polygonIndex,
  selectedId,
  onSelect,
  overlappingIds = [],
}: Props): JSX.Element | null {
  if (polygonIndex.size === 0) return null
  const showOverlap =
    overlappingIds.length > 1 &&
    selectedId !== null &&
    overlappingIds.includes(selectedId)
  return (
    <div className="map-excavation-browser">
      <label htmlFor="map-excavation-browser">Inspect excavation area</label>
      <select
        id="map-excavation-browser"
        className="form-select"
        aria-describedby={showOverlap ? OVERLAP_NOTE_ID : undefined}
        value={selectedId ?? ''}
        onChange={(event) => {
          if (event.currentTarget.value) {
            onSelect(event.currentTarget.value, event.currentTarget)
          }
        }}
      >
        <option value="">Choose a site and area…</option>
        {[...polygonIndex].map(([siteId, polygons]) => (
          <optgroup
            key={siteId}
            label={findMapSite(siteId)?.siteName ?? siteId}
          >
            {polygons.map((polygon) => (
              <option key={polygon.polygonId} value={polygon.polygonId}>
                {polygon.name ?? polygon.polygonId}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      {showOverlap && (
        <p
          id={OVERLAP_NOTE_ID}
          className="map-excavation-browser__overlap"
          role="status"
        >
          {overlappingIds.length} areas overlap where you clicked:{' '}
          {overlapNames(polygonIndex, overlappingIds).join(', ')}. Choose
          another one in this list.
        </p>
      )}
    </div>
  )
}
