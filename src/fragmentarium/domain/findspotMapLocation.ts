import {
  type FindspotMapLocationFields,
  isFindspotMapLocationFields,
  isNonblankString,
} from 'fragmentarium/domain/findspotMapData'
import {
  type MapSiteId,
  findMapSiteByDataParam,
} from 'fragmentarium/domain/mapSites'

export interface FindspotMapLocationDto extends FindspotMapLocationFields {
  readonly source: string
  readonly sourceRevision: string
}

export interface FindspotMapLocation extends FindspotMapLocationDto {
  readonly siteSlug: MapSiteId
}

export function requireFindspotMapLocation(
  value: unknown,
  expectedFindspotId: number,
): FindspotMapLocation {
  if (
    !isFindspotMapLocationFields(value) ||
    value.findspotId !== expectedFindspotId
  ) {
    throw new Error('Invalid findspot map location response')
  }
  const { source, sourceRevision } = value as FindspotMapLocationFields & {
    readonly source?: unknown
    readonly sourceRevision?: unknown
  }
  if (!isNonblankString(source) || !isNonblankString(sourceRevision)) {
    throw new Error('Invalid findspot map location response')
  }

  const site = findMapSiteByDataParam(value.siteId)
  if (!site || site.siteName !== value.siteName) {
    throw new Error('Invalid site in findspot map location response')
  }

  const {
    findspotId,
    siteId,
    siteName,
    polygonIds,
    locationPrecision,
    matchMethod,
    sector,
    area,
    building,
    room,
  } = value

  return {
    findspotId,
    siteId,
    siteSlug: site.siteId,
    siteName,
    polygonIds,
    locationPrecision,
    matchMethod,
    source,
    sourceRevision,
    sector,
    area,
    building,
    room,
  }
}
