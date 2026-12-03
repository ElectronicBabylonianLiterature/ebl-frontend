import { Findspot } from 'fragmentarium/domain/archaeology'
import {
  FindspotDto,
  fromFindspotDto,
} from 'fragmentarium/domain/archaeologyDtos'
import { JsonApiClient } from 'http/JsonApiClient'
import { isNotFoundError } from 'http/ApiClient'
import {
  FindspotMapData,
  FindspotMapDataResponseDto,
  isMapFindspotId,
} from 'fragmentarium/domain/findspotMapData'
import {
  type FindspotMapLocation,
  requireFindspotMapLocation,
} from 'fragmentarium/domain/findspotMapLocation'
import {
  IncompatibleFindspotMapDataError,
  requireCompatibleFindspotMapDataResponse,
} from 'fragmentarium/domain/findspotMapDataSanitizer'
import { findMapSiteByDataParam } from 'fragmentarium/domain/mapSites'
import {
  type MapResearchFilters,
  writeMapResearchFilters,
} from 'fragmentarium/domain/mapResearchFilters'

export interface FindspotRepository {
  fetchFindspots(signal?: AbortSignal): Promise<Findspot[]>
  fetchMapLocation(findspotId: number): Promise<FindspotMapLocation | null>
  fetchMapData(
    siteParam: string,
    signal?: AbortSignal,
    filters?: MapResearchFilters,
  ): Promise<readonly FindspotMapData[]>
}

export class ApiFindspotRepository implements FindspotRepository {
  constructor(private readonly apiClient: JsonApiClient) {}

  fetchFindspots(signal?: AbortSignal): Promise<Findspot[]> {
    return this.apiClient
      .fetchJson<
        FindspotDto[]
      >('/findspots', false, ...(signal ? [signal] : []))
      .then((findspots) => findspots.map(fromFindspotDto))
  }

  async fetchMapLocation(
    findspotId: number,
  ): Promise<FindspotMapLocation | null> {
    if (!isMapFindspotId(findspotId)) return null
    try {
      const response = await this.apiClient.fetchJson(
        `/findspots/${findspotId}/map-location`,
        false,
        undefined,
        { reportNotFound: false },
      )
      return requireFindspotMapLocation(response, findspotId)
    } catch (error) {
      if (isNotFoundError(error)) return null
      throw error
    }
  }

  fetchMapData(
    siteParam: string,
    signal?: AbortSignal,
    filters?: MapResearchFilters,
  ): Promise<readonly FindspotMapData[]> {
    const site = findMapSiteByDataParam(siteParam)
    if (!site) {
      return Promise.reject(
        new IncompatibleFindspotMapDataError(
          'Unknown map-data site parameter ' + siteParam,
        ),
      )
    }

    const query = new URLSearchParams({ site: siteParam })
    writeMapResearchFilters(query, filters)
    return this.apiClient
      .fetchJson<FindspotMapDataResponseDto>(
        `/findspots/map-data?${query}`,
        false,
        ...(signal ? [signal] : []),
      )
      .then((response) =>
        requireCompatibleFindspotMapDataResponse(
          response,
          siteParam,
          site.siteName,
        ),
      )
  }
}
