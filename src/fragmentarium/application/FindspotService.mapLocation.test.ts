import { FindspotService } from 'fragmentarium/application/FindspotService'

function setup() {
  const repository = {
    fetchFindspots: jest.fn(),
    fetchMapData: jest.fn(),
    fetchMapLocation: jest.fn().mockResolvedValue(null),
  }
  return { service: new FindspotService(repository), repository }
}

afterEach(() => {
  jest.restoreAllMocks()
})

it('coalesces requests and caches expected misses until expiry', async () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(0)
  const { service, repository } = setup()

  const pending = service.fetchMapLocation(42)
  expect(service.fetchMapLocation(42)).toBe(pending)
  await expect(pending).resolves.toBeNull()
  expect(service.fetchMapLocation(42)).toBe(pending)
  expect(repository.fetchMapLocation).toHaveBeenCalledTimes(1)

  now.mockReturnValue(60_000)
  await expect(service.fetchMapLocation(42)).resolves.toBeNull()
  expect(repository.fetchMapLocation).toHaveBeenCalledTimes(2)
})

it('retries failed requests without caching the failure', async () => {
  const { service, repository } = setup()
  repository.fetchMapLocation.mockRejectedValueOnce(new Error('offline'))

  await expect(service.fetchMapLocation(42)).rejects.toThrow('offline')
  await expect(service.fetchMapLocation(42)).resolves.toBeNull()
  expect(repository.fetchMapLocation).toHaveBeenCalledTimes(2)
})

it('evicts old entries when the cache is full', async () => {
  const { service, repository } = setup()
  const ids = Array.from({ length: 65 }, (_, id) => id)
  await Promise.all(ids.map((id) => service.fetchMapLocation(id)))

  await service.fetchMapLocation(0)
  expect(repository.fetchMapLocation).toHaveBeenCalledTimes(66)
})

it('keeps the replacement cached when an evicted request rejects', async () => {
  const { service, repository } = setup()
  const { promise, reject } = Promise.withResolvers<null>()
  repository.fetchMapLocation.mockReturnValueOnce(promise)
  const stale = service.fetchMapLocation(0)
  const rejected = expect(stale).rejects.toThrow('offline')
  await Promise.all(
    Array.from({ length: 64 }, (_, id) => service.fetchMapLocation(id + 1)),
  )

  const replacement = service.fetchMapLocation(0)
  reject(new Error('offline'))
  await rejected
  await expect(replacement).resolves.toBeNull()
  expect(service.fetchMapLocation(0)).toBe(replacement)
  expect(repository.fetchMapLocation).toHaveBeenCalledTimes(66)
})
