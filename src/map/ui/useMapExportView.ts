import { useEffect, useMemo, useState } from 'react'
import type { MutableRefObject } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { ExcavationPolygon } from 'map/domain/excavationPolygonIndex'
import {
  toExportRows,
  type MapExportRow,
  type MapExportScope,
} from 'map/domain/mapExportData'
import { subscribeExportViewport } from 'map/domain/mapExportViewport'
import type { FragmentMapDataState } from 'map/domain/useFragmentMapData'

export interface MapExportView {
  readonly rows: readonly MapExportRow[]
  readonly scope: MapExportScope
}

const EMPTY_SCOPE: MapExportScope = { type: 'viewport', bounds: [] }

export default function useMapExportView(
  mapRef: MutableRefObject<MapLibreMap | null>,
  isLayerVisible: boolean,
  polygons: readonly ExcavationPolygon[],
  selectedIds: readonly string[],
  fragmentMapData: FragmentMapDataState,
): MapExportView {
  const [visiblePolygons, setVisiblePolygons] = useState<
    readonly ExcavationPolygon[]
  >([])
  const [scope, setScope] = useState<MapExportScope>(EMPTY_SCOPE)
  const polygonsById = useMemo(
    () => new Map(polygons.map((polygon) => [polygon.polygonId, polygon])),
    [polygons],
  )
  const selectedPolygons = useMemo(() => {
    const matches = selectedIds.flatMap((id) => polygonsById.get(id) ?? [])
    return matches.length === selectedIds.length ? matches : []
  }, [polygonsById, selectedIds])
  const hasSelection = selectedIds.length > 0

  useEffect(() => {
    if (hasSelection) return
    const map = mapRef.current
    if (!map) {
      setVisiblePolygons([])
      setScope(EMPTY_SCOPE)
      return
    }

    return subscribeExportViewport(map, mapRef, {
      isLayerVisible,
      polygonsById,
      setVisiblePolygons,
      setScope,
    })
  }, [hasSelection, isLayerVisible, mapRef, polygonsById])

  const exportPolygons = hasSelection ? selectedPolygons : visiblePolygons
  const rows = useMemo(
    () => toExportRows(exportPolygons, fragmentMapData.sites),
    [exportPolygons, fragmentMapData.sites],
  )

  const exportScope: MapExportScope = !hasSelection
    ? scope
    : selectedIds.length === 1
      ? { type: 'selection', polygonId: selectedIds[0] }
      : { type: 'selection', polygonIds: selectedIds }
  return {
    rows,
    scope: exportScope,
  }
}
