import { decodeHistoricalMaps } from 'map/domain/historicalMaps'
import { rawHistoricalMap } from 'map/testSupport/historicalMap.testSupport'

it('builds a same-origin tile path from validated IDs', () => {
  const [map] = decodeHistoricalMaps([
    { ...rawHistoricalMap, tiles: ['https://outside.example/{z}.png'] },
  ])
  expect(map.tileUrl).toBe(
    '/historical-maps/example-site/example-plan/tiles/{z}/{x}/{y}.png',
  )
  expect(map.bounds).toEqual(rawHistoricalMap.bounds)
  expect(() =>
    decodeHistoricalMaps([rawHistoricalMap, rawHistoricalMap]),
  ).toThrow('Duplicate')
})

it.each([
  null,
  false,
  [null],
  ['plan'],
  [{ ...rawHistoricalMap, id: 1 }],
  [{ ...rawHistoricalMap, id: '../plan' }],
  [{ ...rawHistoricalMap, siteId: null }],
  [{ ...rawHistoricalMap, siteId: '../site' }],
  [{ ...rawHistoricalMap, siteName: 1 }],
  [{ ...rawHistoricalMap, title: null }],
  [{ ...rawHistoricalMap, description: 1 }],
  [{ ...rawHistoricalMap, attribution: undefined }],
  [{ ...rawHistoricalMap, minZoom: '1' }],
  [{ ...rawHistoricalMap, minZoom: -1 }],
  [{ ...rawHistoricalMap, maxZoom: 23 }],
  [{ ...rawHistoricalMap, maxZoom: 1 }],
  [{ ...rawHistoricalMap, tileSize: 512 }],
  [{ ...rawHistoricalMap, defaultOpacity: null }],
  [{ ...rawHistoricalMap, defaultOpacity: -1 }],
  [{ ...rawHistoricalMap, defaultOpacity: 2 }],
  [{ ...rawHistoricalMap, bounds: null }],
  [{ ...rawHistoricalMap, bounds: [1, 2, 3] }],
  [{ ...rawHistoricalMap, bounds: [1, 2, 3, Infinity] }],
  [{ ...rawHistoricalMap, bounds: [-181, 35, 44, 36] }],
  [{ ...rawHistoricalMap, bounds: [43, 35, 181, 36] }],
  [{ ...rawHistoricalMap, bounds: [43, -86, 44, 36] }],
  [{ ...rawHistoricalMap, bounds: [43, 35, 44, 86] }],
  [{ ...rawHistoricalMap, bounds: [44, 35, 43, 36] }],
  [{ ...rawHistoricalMap, bounds: [43, 36, 44, 35] }],
])('rejects invalid catalog data %#', (value) => {
  expect(() => decodeHistoricalMaps(value)).toThrow('Invalid historical map')
})
