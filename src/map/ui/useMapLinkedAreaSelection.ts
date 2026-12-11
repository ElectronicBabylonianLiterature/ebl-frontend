import { useCallback, useEffect, useRef } from 'react'
import {
  type ExcavationPolygonIndex,
  findExcavationPolygon,
  resolveExcavationAreaGroup,
} from 'map/domain/excavationPolygonIndex'
import type { BoundingBox } from 'map/domain/mapGeometry'
import { mapSelectionPolygonIds } from 'map/domain/mapSelection'
import type { MapExperience } from 'map/ui/useMapExperience'
import type useMapResearchSelection from 'map/ui/useMapResearchSelection'

type ResearchSelection = ReturnType<typeof useMapResearchSelection>

interface Options {
  readonly experience: Pick<
    MapExperience,
    'filter' | 'selection' | 'setSelection'
  >
  readonly research: ResearchSelection
  readonly polygonIndex: ExcavationPolygonIndex
  readonly isLoaded: boolean
  readonly error: Error | null
  readonly refreshIndex?: () => void
  readonly onSelectFromUrl?: (bounds: BoundingBox) => void
}

type LinkedResearch = Pick<
  ResearchSelection,
  'selectedAreaIds' | 'selectAreas' | 'close' | 'clear'
>

function clearLinkedResearch(research: LinkedResearch): void {
  if (document.activeElement?.closest('.map-research-inspector')) {
    research.close()
  } else {
    research.clear()
  }
}

function synchronizeLinkedArea(
  polygonIds: readonly string[],
  setSelection: MapExperience['setSelection'],
  research: LinkedResearch,
  refreshMissingGeometry: () => boolean,
  {
    polygonIndex,
    isLoaded,
    error,
    onSelectFromUrl,
  }: Pick<Options, 'polygonIndex' | 'isLoaded' | 'error' | 'onSelectFromUrl'>,
): void {
  if (polygonIds.length === 0) {
    if (research.selectedAreaIds.length) clearLinkedResearch(research)
    return
  }
  if (!isLoaded || error !== null) return
  const selected = research.selectedAreaIds
  const isCurrentSelection =
    polygonIds.length === selected.length &&
    polygonIds.every((id, index) => id === selected[index])
  const firstPolygon = findExcavationPolygon(polygonIndex, polygonIds[0])
  const target =
    firstPolygon && polygonIds.length > 1
      ? resolveExcavationAreaGroup(
          polygonIndex,
          firstPolygon.siteId,
          polygonIds,
        )
      : firstPolygon
  if (!target) {
    if (
      !isCurrentSelection &&
      polygonIds.some((id) => !findExcavationPolygon(polygonIndex, id)) &&
      refreshMissingGeometry()
    )
      return
    setSelection(null)
    if (research.selectedAreaIds.length) clearLinkedResearch(research)
    return
  }
  if (isCurrentSelection) return
  if (target.bounds) onSelectFromUrl?.(target.bounds)
  research.selectAreas(polygonIds, document.body, false)
}

export default function useMapLinkedAreaSelection({
  experience,
  research,
  polygonIndex,
  isLoaded,
  error,
  refreshIndex,
  onSelectFromUrl,
}: Options) {
  const { selection, setSelection } = experience
  const { selectedAreaIds, selectArea, selectAreas, selectSite, close, clear } =
    research
  const refreshAttempt = useRef<{
    readonly selectionKey: string
    readonly previousIndex: ExcavationPolygonIndex
  } | null>(null)
  useEffect(() => {
    const polygonIds = mapSelectionPolygonIds(selection)
    const selectionKey = JSON.stringify(polygonIds)
    if (refreshAttempt.current?.selectionKey !== selectionKey)
      refreshAttempt.current = null
    synchronizeLinkedArea(
      polygonIds,
      setSelection,
      { selectedAreaIds, selectAreas, close, clear },
      () => {
        if (!refreshIndex) return false
        if (refreshAttempt.current)
          return refreshAttempt.current.previousIndex === polygonIndex
        refreshAttempt.current = { selectionKey, previousIndex: polygonIndex }
        refreshIndex()
        return true
      },
      { polygonIndex, isLoaded, error, onSelectFromUrl },
    )
  }, [
    selection,
    setSelection,
    selectedAreaIds,
    selectAreas,
    close,
    clear,
    polygonIndex,
    isLoaded,
    error,
    refreshIndex,
    onSelectFromUrl,
  ])
  return {
    selectSite: useCallback(
      (id: string, trigger?: HTMLElement) => {
        setSelection(null)
        selectSite(id, trigger)
      },
      [setSelection, selectSite],
    ),
    selectArea: useCallback(
      (id: string, trigger?: HTMLElement, focusInspector = true) => {
        setSelection({ type: 'excavation-area', polygonId: id })
        selectArea(id, trigger, focusInspector)
      },
      [setSelection, selectArea],
    ),
    close: useCallback(() => {
      setSelection(null)
      close()
    }, [setSelection, close]),
  }
}
