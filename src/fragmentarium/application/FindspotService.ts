import { Findspot } from 'fragmentarium/domain/archaeology'
import { FindspotRepository } from 'fragmentarium/infrastructure/FindspotRepository'
import { FindspotMapData } from 'fragmentarium/domain/findspotMapData'
import { mapDataSiteParam } from 'fragmentarium/domain/mapSites'
import type { MapResearchFilters } from 'fragmentarium/domain/mapResearchFilters'

export class UnsupportedMapDataSiteError extends Error {
  constructor(readonly siteId: string) {
    super(`No map-data endpoint is configured for site "${siteId}"`)
    this.name = 'UnsupportedMapDataSiteError'
  }
}

export class FindspotService {
  constructor(private readonly findspotRepository: FindspotRepository) {}

  fetchFindspots(signal?: AbortSignal): Promise<Findspot[]> {
    return this.findspotRepository.fetchFindspots(...(signal ? [signal] : []))
  }

  fetchMapData(
    siteId: string,
    signal?: AbortSignal,
    filters?: MapResearchFilters,
  ): Promise<readonly FindspotMapData[]> {
    const siteParam = mapDataSiteParam(siteId)
    return siteParam === null
      ? Promise.reject(new UnsupportedMapDataSiteError(siteId))
      : filters
        ? this.findspotRepository.fetchMapData(siteParam, signal, filters)
        : signal
          ? this.findspotRepository.fetchMapData(siteParam, signal)
          : this.findspotRepository.fetchMapData(siteParam)
  }
}
