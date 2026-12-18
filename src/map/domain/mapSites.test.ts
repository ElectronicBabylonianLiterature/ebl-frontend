import {
  MAP_SITE_IDS,
  mapDataSiteParam,
  mapSites,
} from 'fragmentarium/domain/mapSites'

describe('mapSites linkage configuration', () => {
  it('configures the verified backend endpoint for every site', () => {
    expect(
      mapSites().map(({ siteId, mapDataSiteParam }) => [
        siteId,
        mapDataSiteParam,
      ]),
    ).toEqual([
      ['assur', 'ASSUR'],
      ['kalhu', 'KALHU'],
      ['nippur', 'NIPPUR'],
      ['uruk', 'URUK'],
      ['emar', 'EMAR'],
    ])
    expect(MAP_SITE_IDS.every((siteId) => mapDataSiteParam(siteId))).toBe(true)
  })

  it('rejects unknown sites rather than forwarding arbitrary parameters', () => {
    expect(mapDataSiteParam('babylon')).toBeNull()
  })
})
