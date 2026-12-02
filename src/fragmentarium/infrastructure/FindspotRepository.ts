import { Findspot } from 'fragmentarium/domain/archaeology'
import {
  FindspotDto,
  fromFindspotDto,
} from 'fragmentarium/domain/archaeologyDtos'
import { JsonApiClient } from 'http/JsonApiClient'
import {
  FindspotMapData,
  FindspotMapDataResponseDto,
} from 'fragmentarium/domain/findspotMapData'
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
