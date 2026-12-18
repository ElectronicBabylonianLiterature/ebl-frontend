import React, { useState } from 'react'
import { polygonLinkedData } from 'map/domain/polygonLinkedData'
import type { MapTabState } from 'map/ui/useMapTabState'
import MapSelectionInspector from 'map/ui/MapSelectionInspector'
import MapExcavationBrowser from 'map/ui/MapExcavationBrowser'
import MapPanelDock from 'map/ui/MapPanelDock'
import MapInspector from 'map/ui/MapInspector'
import MapVisualizationControl from 'map/ui/MapVisualizationControl'
import MapMeasurePanel from 'map/ui/MapMeasurePanel'
import MapSpatialSearchPanel from 'map/ui/MapSpatialSearchPanel'
import MapHistoricalMaps from 'map/ui/MapHistoricalMaps'
import MapHistoricalMapInfo from 'map/ui/MapHistoricalMapInfo'
import MapExportPanel from 'map/ui/MapExportPanel'
import MapTerrainPanel from 'map/ui/MapTerrainPanel'
import { exportDataStatuses } from 'map/domain/mapExportData'
import type { FindspotService } from 'fragmentarium/application/FindspotService'
import { mapResearchCohort } from 'fragmentarium/domain/mapResearchFilters'
import MapResearchFilters from 'map/ui/MapResearchFilters'
import { isUnavailableGenre } from 'map/ui/useMapGenreAuthority'
import useMapFindspotRegistry from 'map/ui/useMapFindspotRegistry'
import type { MapPanelDefinition } from 'map/ui/MapToolbar'
import { FindspotEmptyState, FindspotSearchList } from 'map/ui/FindspotResults'

export default function MapResearchSidebar({
  state,
  findspotService,
}: {
  readonly state: MapTabState
  readonly findspotService?: Pick<FindspotService, 'fetchFindspots'>
}): JSX.Element {
  const [registryRequest, setRegistryRequest] = useState(0)
  const findspotRegistry = useMapFindspotRegistry(
    findspotService,
    registryRequest,
  )
  const researchFilters = state.experience.researchFilters
  const cohort = researchFilters && mapResearchCohort(researchFilters)
  const invalidGenre = isUnavailableGenre(
    state.genre.genres,
    researchFilters?.genre,
  )
  const panels: readonly MapPanelDefinition[] = [
    {
      id: 'research-filters',
      label: 'Research filters',
      isSupported: true,
      render: () => (
        <MapResearchFilters
          filters={researchFilters}
          onChange={state.experience.setResearchFilters}
          genres={state.genre.genres}
          retryGenres={state.genre.retry}
          retryGeometry={
            state.isExcavationGeometryUnavailable ? state.retryAreas : undefined
          }
          data={state.fragmentMapData}
        />
      ),
    },
    {
      id: 'visualization',
      label: 'Visualization',
      isSupported:
        state.canShowExcavationAreas && !state.isExcavationAreasUnavailable,
      render: () => (
        <MapVisualizationControl
          mode={state.visualization.effectiveMode}
          legend={state.visualization.legend}
          isDensityAvailable={state.visualization.isDensityAvailable}
          hasUnavailableData={state.visualization.hasUnavailableData}
          cohort={cohort}
          onModeChange={state.experience.setVisualization}
        />
      ),
    },
    {
      id: 'measurement',
      label: 'Measure',
      isSupported: !state.isBackgroundUnavailable,
      onKeyDown: state.measurement.handleKeyDown,
      render: () => <MapMeasurePanel measurement={state.measurement} />,
    },
    {
      id: 'spatial-search',
      label: 'Search area',
      isSupported:
        state.canShowExcavationAreas &&
        !state.isExcavationAreasUnavailable &&
        !state.isBackgroundUnavailable,
      render: () => (
        <MapSpatialSearchPanel
          spatialSearch={state.spatialSearch}
          findspots={state.fragmentMapData.findspots}
          researchFilters={researchFilters}
        />
      ),
    },
    {
      id: 'historical-maps',
      label: 'Historical maps',
      isSupported: state.historicalMap.enabled,
      render: () => <MapHistoricalMaps {...state.historicalMap} />,
    },
    {
      id: 'export',
      label: 'Export',
      isSupported:
        state.canShowExcavationAreas && !state.isExcavationAreasUnavailable,
      render: () => (
        <MapExportPanel
          rows={state.exportView.rows}
          scope={state.exportView.scope}
          buildContext={() => ({
            visualization: state.visualization.effectiveMode,
            siteFilter: state.experience.filter,
            researchFilters,
            shareUrl: window.location.href,
            exportedAt: new Date().toISOString(),
            scope: state.exportView.scope,
            dataStatuses: exportDataStatuses(state.fragmentMapData.sites),
          })}
        />
      ),
    },
    {
      id: 'terrain',
      label: 'Terrain',
      isSupported: !state.isBackgroundUnavailable,
      render: () => (
        <MapTerrainPanel
          terrain={state.terrain}
          onChange={state.experience.setTerrain}
        />
      ),
    },
  ]
  return (
    <aside className="map-research-panel" aria-label="Site research">
      <MapPanelDock
        panel={state.panel}
        panels={panels}
        status={
          <>
            {cohort && state.panel.active !== 'research-filters' && (
              <p className="map-research-cohort">
                {invalidGenre
                  ? 'This map link uses an unavailable genre. Open Research filters to change it.'
                  : `Research cohort · ${cohort}`}
              </p>
            )}
            {state.historicalMap.enabled && (
              <MapHistoricalMapInfo
                tool={state.historicalMap}
                panelOpen={state.panel.active === 'historical-maps'}
              />
            )}
          </>
        }
      />
      <MapSelectionInspector
        research={state.research}
        provenances={state.provenances}
        polygonIndex={state.polygonIndex}
        showOverlayContext={state.historicalMap.selected !== undefined}
        researchFilters={researchFilters}
        renderAreaDetails={(polygon) => (
          <MapInspector
            key={polygon.polygonId}
            polygon={polygon}
            visualizationMode={state.visualization.effectiveMode}
            siteFilter={state.experience.filter}
            researchFilters={researchFilters}
            findspotRegistry={findspotRegistry}
            onRequestRegistry={
              findspotService?.fetchFindspots
                ? () => {
                    if (
                      !registryRequest ||
                      findspotRegistry === 'unavailable'
                    ) {
                      setRegistryRequest((request) => request + 1)
                    }
                  }
                : undefined
            }
            {...polygonLinkedData(state.fragmentMapData, polygon)}
          />
        )}
      />
      <MapExcavationBrowser
        polygonIndex={state.polygonIndex}
        selectedId={state.research.selectedAreaId}
        onSelect={state.inspectArea}
        overlappingIds={state.overlappingAreaIds}
      />
      <FindspotEmptyState
        provenances={state.filteredProvenances}
        filter={state.experience.filter}
      />
      <FindspotSearchList
        provenances={state.filteredProvenances}
        selectedId={state.research.selectedSiteId}
        onSelect={state.inspectSite}
      />
    </aside>
  )
}
