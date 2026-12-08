import { useCallback } from 'react'
import useMapUrlState from 'map/ui/useMapUrlState'
import type { MapSelection } from 'map/domain/mapSelection'
import type { MapVisualizationMode } from 'map/domain/mapChoroplethScale'
import type { HistoricalMapSelection } from 'map/domain/historicalMapSelection'
import type { MapResearchFilters } from 'fragmentarium/domain/mapResearchFilters'

export interface MapExperience {
  readonly researchFilters?: MapResearchFilters
  readonly setResearchFilters: (filters?: MapResearchFilters) => void
  readonly filter: string
  readonly selection: MapSelection | null
  readonly showExcavationAreas: boolean
  readonly terrain: boolean
  readonly setTerrain: (isEnabled: boolean) => void
  readonly visualization: MapVisualizationMode
  readonly historicalMap?: HistoricalMapSelection
  readonly setHistoricalMap: (
    historicalMap: HistoricalMapSelection | undefined,
  ) => void
  readonly setSelection: (selection: MapSelection | null) => void
  readonly setFilter: (filter: string) => void
  readonly setShowExcavationAreas: (isVisible: boolean) => void
  readonly setVisualization: (mode: MapVisualizationMode) => void
}

export default function useMapExperience(): MapExperience {
  const { state, update } = useMapUrlState()
  return {
    researchFilters: state.researchFilters,
    setResearchFilters: useCallback(
      (researchFilters?: MapResearchFilters) =>
        update({ researchFilters }, false),
      [update],
    ),
    filter: state.filter,
    selection: state.selection,
    showExcavationAreas: state.showExcavationAreas,
    visualization: state.visualization,
    terrain: state.terrain,
    setTerrain: useCallback(
      (terrain: boolean) => update({ terrain }),
      [update],
    ),
    historicalMap: state.historicalMap,
    setHistoricalMap: useCallback(
      (historicalMap: HistoricalMapSelection | undefined) =>
        update({ historicalMap }),
      [update],
    ),
    setSelection: useCallback(
      (selection: MapSelection | null) => update({ selection }),
      [update],
    ),
    setFilter: useCallback(
      (filter: string) => {
        if (filter !== state.filter) update({ filter, selection: null })
      },
      [state.filter, update],
    ),
    setShowExcavationAreas: useCallback(
      (showExcavationAreas: boolean) => update({ showExcavationAreas }),
      [update],
    ),
    setVisualization: useCallback(
      (visualization: MapVisualizationMode) => update({ visualization }),
      [update],
    ),
  }
}
