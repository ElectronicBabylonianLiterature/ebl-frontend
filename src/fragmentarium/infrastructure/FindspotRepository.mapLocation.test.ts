import { ApiFindspotRepository } from 'fragmentarium/infrastructure/FindspotRepository'
import { ApiError } from 'http/ApiClient'

const apiClient = {
  fetchJson: jest.fn(),
  postJson: jest.fn(),
  fetchBlob: jest.fn(),
}
const repository = new ApiFindspotRepository(apiClient)
const locationDto = {
  findspotId: 42,
  siteId: 'URUK',
  siteName: 'Uruk',
  polygonIds: ['uruk-a', 'uruk-b'],
  locationPrecision: 'excavation-area',
  matchMethod: 'curated',
  source: 'Uruk map',
  sourceRevision: '2026-06',
}

beforeEach(() => {
  apiClient.fetchJson.mockReset()
})

it('resolves all polygon IDs using the canonical site config', async () => {
  apiClient.fetchJson.mockResolvedValueOnce(locationDto)

  await expect(repository.fetchMapLocation(42)).resolves.toMatchObject({
    ...locationDto,
    siteSlug: 'uruk',
  })
  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    '/findspots/42/map-location',
    false,
    undefined,
    { reportNotFound: false },
  )
})

it('treats a 404 from an unmapped findspot or older API as a cacheable miss', async () => {
  apiClient.fetchJson.mockRejectedValueOnce(new ApiError('Not found', {}, 404))
  await expect(repository.fetchMapLocation(42)).resolves.toBeNull()
})

it('keeps API failures distinct from expected misses', async () => {
  const error = new ApiError('Unavailable', {}, 500)
  apiClient.fetchJson.mockRejectedValueOnce(error)
  await expect(repository.fetchMapLocation(42)).rejects.toBe(error)
})

it.each([-1, 0.1, Number.MAX_SAFE_INTEGER + 1, NaN])(
  'skips requests for invalid findspot ID %s',
  async (id) => {
    await expect(repository.fetchMapLocation(id)).resolves.toBeNull()
    expect(apiClient.fetchJson).not.toHaveBeenCalled()
  },
)

it.each([
  undefined,
  {},
  { ...locationDto, findspotId: 43 },
  { ...locationDto, siteId: 'uruk' },
  { ...locationDto, siteId: 'NINEVEH' },
  { ...locationDto, siteName: 'Nippur' },
  { ...locationDto, polygonIds: [] },
  { ...locationDto, polygonIds: ['uruk-a', 'uruk-a'] },
  { ...locationDto, polygonIds: ['uruk-a', null] },
  { ...locationDto, locationPrecision: 'exact' },
  { ...locationDto, sourceRevision: '' },
])('rejects an inconsistent or malformed map location %#', async (value) => {
  apiClient.fetchJson.mockResolvedValueOnce(value)
  await expect(repository.fetchMapLocation(42)).rejects.toThrow(
    'findspot map location response',
  )
})
