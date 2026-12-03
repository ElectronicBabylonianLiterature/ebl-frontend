import { useCallback, useEffect } from 'react'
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
  const firstPolygon = findExcavationPolygon(polygonIndex, polygonIds[0])
  const group =
    firstPolygon && polygonIds.length > 1
      ? resolveExcavationAreaGroup(
          polygonIndex,
          firstPolygon.siteId,
          polygonIds,
        )
      : null
  if (!firstPolygon || (polygonIds.length > 1 && !group)) {
    setSelection(null)
    if (research.selectedAreaIds.length) clearLinkedResearch(research)
    return
  }
  const selected = research.selectedAreaIds
  if (
    polygonIds.length !== selected.length ||
    polygonIds.some((id, index) => id !== selected[index])
  ) {
    const bounds = group?.bounds ?? firstPolygon.bounds
    if (bounds) onSelectFromUrl?.(bounds)
    research.selectAreas(polygonIds, document.body, false)
  }
}

export default function useMapLinkedAreaSelection({
  experience,
  research,
  polygonIndex,
  isLoaded,
  error,
  onSelectFromUrl,
}: Options) {
  const { selection, setSelection } = experience
  const { selectedAreaIds, selectArea, selectAreas, selectSite, close, clear } =
    research
  useEffect(
    () =>
      synchronizeLinkedArea(
        mapSelectionPolygonIds(selection),
        setSelection,
        { selectedAreaIds, selectAreas, close, clear },
        { polygonIndex, isLoaded, error, onSelectFromUrl },
      ),
    [
      selection,
      setSelection,
      selectedAreaIds,
      selectAreas,
      close,
      clear,
      polygonIndex,
      isLoaded,
      error,
      onSelectFromUrl,
    ],
  )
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
