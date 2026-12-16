import React, { useId } from 'react'
import { Link } from 'react-router-dom'
import type { Geometry, Position } from 'geojson'
import type { FindspotMapLocation } from 'fragmentarium/domain/findspotMapLocation'
import type { ExcavationPolygon } from 'map/domain/excavationPolygonIndex'
import type { BoundingBox } from 'map/domain/mapGeometry'
import { boundingBoxesIntersect } from 'map/domain/spatialPredicates'
import { toRadians } from 'map/domain/geodesy'
import { excavationAreaSelection } from 'map/domain/mapSelection'
import {
  DEFAULT_MAP_URL_STATE,
  serializeMapUrlState,
} from 'map/domain/mapUrlState'
import useTabletMapReturnFocus from 'fragmentarium/ui/info/useTabletMapReturnFocus'
import 'fragmentarium/ui/info/TabletFindspotMapPreview.sass'

interface Props {
  readonly location: FindspotMapLocation
  readonly polygons: readonly ExcavationPolygon[]
  readonly context: readonly ExcavationPolygon[]
  readonly bounds: BoundingBox
  readonly isFindspotUncertain?: boolean | null
}

type Project = (position: Position) => string

const VIEW_BOX = [-50, -50, 100, 100] as const

function pathForGeometry(geometry: Geometry, project: Project): string {
  const rings =
    geometry.type === 'Polygon'
      ? geometry.coordinates
      : geometry.type === 'MultiPolygon'
        ? geometry.coordinates.flat()
        : []

  return rings.map((ring) => `M${ring.map(project).join('L')}Z`).join('')
}

function createMapProjection([west, south, east, north]: BoundingBox): {
  readonly project: Project
  readonly includes: (bounds: BoundingBox | null) => boolean
} | null {
  const longitude = (west + east) / 2
  const latitude = (south + north) / 2
  const longitudeScale = Math.cos(toRadians(latitude))
  const span = Math.max((east - west) * longitudeScale, north - south)
  if (!Number.isFinite(span) || span <= 0) return null

  const scale = 25 / span
  const latitudeMargin = VIEW_BOX[3] / scale
  const longitudeMargin = latitudeMargin / longitudeScale
  const frame: BoundingBox = [
    longitude - longitudeMargin,
    latitude - latitudeMargin,
    longitude + longitudeMargin,
    latitude + latitudeMargin,
  ]
  return {
    project: ([x, y]) =>
      `${((x - longitude) * longitudeScale * scale).toFixed(3)},${(
        (latitude - y) *
        scale
      ).toFixed(3)}`,
    includes: (bounds) =>
      bounds !== null &&
      bounds.every(Number.isFinite) &&
      boundingBoxesIntersect(bounds, frame),
  }
}

export default function TabletFindspotMapPreview({
  location,
  polygons,
  context,
  bounds,
  isFindspotUncertain,
}: Props): JSX.Element | null {
  const descriptionId = useId()
  const { linkRef, rememberFocus } = useTabletMapReturnFocus(
    location.findspotId,
  )
  const selection = excavationAreaSelection(location.polygonIds)
  const projection = createMapProjection(bounds)
  if (!selection || !projection || polygons.length === 0) return null

  const selectedIds = new Set(location.polygonIds)
  const surroundingAreas = context.filter(
    (polygon) =>
      !selectedIds.has(polygon.polygonId) &&
      projection.includes(polygon.bounds),
  )
  const search = serializeMapUrlState({ ...DEFAULT_MAP_URL_STATE, selection })
  const legendId =
    surroundingAreas.length > 0 ? `${descriptionId}-legend` : null
  const mappedAreas = `${polygons.length} highlighted excavation ${
    polygons.length === 1 ? 'area' : 'areas'
  }`

  return (
    <Link
      ref={linkRef}
      onClick={rememberFocus}
      to={`/tools/map?${search}`}
      className="TabletFindspotMapPreview"
      aria-label={`Open in map for ${location.siteName}`}
      aria-describedby={
        legendId ? `${descriptionId} ${legendId}` : descriptionId
      }
    >
      <span className="TabletFindspotMapPreview__map">
        <svg
          className="TabletFindspotMapPreview__geometry"
          viewBox={VIEW_BOX.join(' ')}
          role="img"
          aria-label={`${location.siteName}, ${mappedAreas}`}
        >
          {surroundingAreas.map((polygon) => (
            <path
              key={polygon.polygonId}
              d={pathForGeometry(polygon.geometry, projection.project)}
              className="TabletFindspotMapPreview__context"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          {polygons.map((polygon) => (
            <path
              key={polygon.polygonId}
              data-testid="tablet-findspot-highlight"
              d={pathForGeometry(polygon.geometry, projection.project)}
              className="TabletFindspotMapPreview__selected"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        <span className="TabletFindspotMapPreview__north" aria-hidden="true">
          ↑ N
        </span>
        <span
          className="TabletFindspotMapPreview__credit"
          title={`Mapping from ${location.source} (${location.sourceRevision})`}
        >
          eBL map data
        </span>
      </span>
      <span className="TabletFindspotMapPreview__caption">
        {legendId && (
          <span id={legendId} className="TabletFindspotMapPreview__legend">
            Nearby excavation areas
          </span>
        )}
        <strong className="TabletFindspotMapPreview__site">
          {location.siteName}
        </strong>
        <span
          id={descriptionId}
          className="TabletFindspotMapPreview__precision"
        >
          Excavation-area precision{' '}
          {polygons.length > 1 && (
            <span className="TabletFindspotMapPreview__detail">
              {polygons.length} mapped areas{' '}
            </span>
          )}
          {isFindspotUncertain && (
            <span className="TabletFindspotMapPreview__detail TabletFindspotMapPreview__uncertain">
              Uncertain findspot
            </span>
          )}
        </span>
        <span className="TabletFindspotMapPreview__action">
          Open in map <span aria-hidden="true">→</span>
        </span>
      </span>
    </Link>
  )
}
