import { findspotFactory } from 'test-support/fragment-data-fixtures'
import { ApiFindspotRepository } from 'fragmentarium/infrastructure/FindspotRepository'
import { testDelegation, TestData } from 'test-support/utils'
import {
  fromFindspotDto,
  toFindspotDto,
} from 'fragmentarium/domain/archaeologyDtos'
import { IncompatibleFindspotMapDataError } from 'fragmentarium/domain/findspotMapDataSanitizer'

const apiClient = {
  fetchJson: jest.fn(),
  postJson: jest.fn(),
  fetchBlob: jest.fn(),
}
const findspotRepository = new ApiFindspotRepository(apiClient)
const expectedFindspots = findspotFactory
  .buildList(3)
  .map((findspot) => fromFindspotDto(toFindspotDto(findspot)))
const expectedMapData = [
  {
    findspotId: 123,
    siteId: 'ASSUR',
    siteName: 'Aššur',
    polygonIds: ['assur-area-a-checksum'],
    accessibleFragmentCount: 18,
    locationPrecision: 'excavation-area' as const,
    matchMethod: 'verified-source' as const,
    sector: null,
    area: 'Area A',
    building: null,
    room: null,
  },
]

const testData: TestData<ApiFindspotRepository>[] = [
  new TestData(
    'fetchFindspots',
    [],
    apiClient.fetchJson,
    expectedFindspots,
    ['/findspots', false],
    Promise.resolve(expectedFindspots.map(toFindspotDto)),
  ),
  new TestData(
    'fetchMapData',
    ['ASSUR'],
    apiClient.fetchJson,
    expectedMapData,
    ['/findspots/map-data?site=ASSUR', false],
    Promise.resolve({ findspots: expectedMapData }),
  ),
]

testDelegation(findspotRepository, testData)

it('omits the signal on a subsequent fetchFindspots() call', async () => {
  const { signal } = new AbortController()
  apiClient.fetchJson
    .mockReset()
    .mockResolvedValueOnce([])
    .mockResolvedValueOnce(expectedFindspots.map(toFindspotDto))

  await expect(findspotRepository.fetchFindspots(signal)).resolves.toEqual([])
  await expect(findspotRepository.fetchFindspots()).resolves.toEqual(
    expectedFindspots,
  )
  expect(apiClient.fetchJson).toHaveBeenCalledTimes(2)
  expect(apiClient.fetchJson).toHaveBeenNthCalledWith(
    1,
    '/findspots',
    false,
    signal,
  )
  expect(apiClient.fetchJson.mock.calls[0][2]).toBe(signal)
  expect(apiClient.fetchJson).toHaveBeenNthCalledWith(2, '/findspots', false)
})

describe('fetchMapData compatibility', () => {
  beforeEach(() => jest.clearAllMocks())

  it.each([
    ['ASSUR', 'Aššur'],
    ['KALHU', 'Kalḫu'],
    ['NIPPUR', 'Nippur'],
    ['URUK', 'Uruk'],
    ['EMAR', 'Emar'],
  ])('maps exact verified site contract %s', async (siteId, siteName) => {
    const row = {
      ...expectedMapData[0],
      siteId,
      siteName,
      polygonIds: [`${siteId.toLowerCase()}-area-a-checksum`],
    }
    apiClient.fetchJson.mockResolvedValueOnce({ findspots: [row] })

    await expect(findspotRepository.fetchMapData(siteId)).resolves.toEqual([
      row,
    ])
    expect(apiClient.fetchJson).toHaveBeenCalledWith(
      `/findspots/map-data?site=${siteId}`,
      false,
    )
  })

  it('accepts omitted optional location metadata at the HTTP boundary', async () => {
    const row = Object.fromEntries(
      Object.entries(expectedMapData[0]).filter(
        ([key]) => !['sector', 'area', 'building', 'room'].includes(key),
      ),
    )
    apiClient.fetchJson.mockResolvedValueOnce({ findspots: [row] })
    await expect(findspotRepository.fetchMapData('ASSUR')).resolves.toEqual([
      {
        ...expectedMapData[0],
        sector: null,
        area: null,
        building: null,
        room: null,
      },
    ])
  })

  it('rejects a noncanonical site without making a request', async () => {
    await expect(
      findspotRepository.fetchMapData('assur'),
    ).rejects.toBeInstanceOf(IncompatibleFindspotMapDataError)
    expect(apiClient.fetchJson).not.toHaveBeenCalled()
  })

  it.each([
    {},
    { findspots: 'not-array' },
    {
      findspots: [
        ...expectedMapData,
        { ...expectedMapData[0], findspotId: 124, polygonIds: [] },
      ],
    },
  ])('rejects malformed response %#', async (response) => {
    apiClient.fetchJson.mockResolvedValueOnce(response)

    await expect(
      findspotRepository.fetchMapData('ASSUR'),
    ).rejects.toBeInstanceOf(IncompatibleFindspotMapDataError)
  })
})
