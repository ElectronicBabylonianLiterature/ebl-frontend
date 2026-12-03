import { Findspot } from 'fragmentarium/domain/archaeology'
import { FindspotRepository } from 'fragmentarium/infrastructure/FindspotRepository'
import { FindspotMapData } from 'fragmentarium/domain/findspotMapData'
import { mapDataSiteParam } from 'fragmentarium/domain/mapSites'
import type { MapResearchFilters } from 'fragmentarium/domain/mapResearchFilters'
import type { FindspotMapLocation } from 'fragmentarium/domain/findspotMapLocation'

const MAP_LOCATION_TTL_MS = 60_000
const MAP_LOCATION_CACHE_LIMIT = 64

interface CachedMapLocation {
  readonly response: Promise<FindspotMapLocation | null>
  expiresAt: number
}

export class UnsupportedMapDataSiteError extends Error {
  constructor(readonly siteId: string) {
    super(`No map-data endpoint is configured for site "${siteId}"`)
    this.name = 'UnsupportedMapDataSiteError'
  }
}

export class FindspotService {
  // This route only returns public findspot metadata, independent of fragment access.
  private readonly mapLocations = new Map<number, CachedMapLocation>()

  constructor(private readonly findspotRepository: FindspotRepository) {}

  fetchFindspots(signal?: AbortSignal): Promise<Findspot[]> {
    return this.findspotRepository.fetchFindspots(...(signal ? [signal] : []))
  }

  fetchMapLocation(findspotId: number): Promise<FindspotMapLocation | null> {
    const cached = this.mapLocations.get(findspotId)
    if (cached && cached.expiresAt > Date.now()) return cached.response

    this.mapLocations.delete(findspotId)
    if (this.mapLocations.size >= MAP_LOCATION_CACHE_LIMIT) {
      const oldest = this.mapLocations.keys().next()
      if (!oldest.done) this.mapLocations.delete(oldest.value)
    }

    const entry: CachedMapLocation = {
      response: this.findspotRepository.fetchMapLocation(findspotId).then(
        (location) => {
          entry.expiresAt = Date.now() + MAP_LOCATION_TTL_MS
          return location
        },
        (error: unknown) => {
          if (this.mapLocations.get(findspotId) === entry)
            this.mapLocations.delete(findspotId)
          throw error
        },
      ),
      expiresAt: Infinity,
    }
    this.mapLocations.set(findspotId, entry)
    return entry.response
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
