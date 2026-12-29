import BibliographyService from 'bibliography/application/BibliographyService'
import {
  cacheEntryLifetimeInMilliseconds,
  maximumCachedEntries,
} from 'bibliography/application/BibliographyEntryLoader'
import {
  createBibliographyRepositoryMock,
  createDeferred,
} from 'bibliography/application/BibliographyService.testSupport'
import BibliographyEntry from 'bibliography/domain/BibliographyEntry'

const alias = 'RN1971axx'
const canonical = 'Q123'
const older = new BibliographyEntry({ id: canonical, title: 'First edition' })
const newer = new BibliographyEntry({ id: canonical, title: 'Revised edition' })

async function expectFreshReads(service: BibliographyService): Promise<void> {
  await expect(service.find(alias)).resolves.toBe(newer)
  await expect(service.find(canonical)).resolves.toBe(newer)
  const entries = await service.findManyById([alias, canonical])
  expect(entries.get(alias)).toBe(newer)
  expect(entries.get(canonical)).toBe(newer)
}

test('a late direct alias read preserves the newer canonical title', async () => {
  const repository = createBibliographyRepositoryMock()
  const service = new BibliographyService(repository)
  const pending = createDeferred<BibliographyEntry>()
  repository.find
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(newer)

  const original = service.find(alias)
  await expect(service.find(canonical)).resolves.toBe(newer)
  pending.resolve(older)

  await expect(original).resolves.toBe(older)
  await expectFreshReads(service)
  expect(repository.find).toHaveBeenCalledTimes(2)
  expect(repository.find).toHaveBeenNthCalledWith(1, alias)
  expect(repository.find).toHaveBeenNthCalledWith(2, canonical)
  expect(repository.findMany).not.toHaveBeenCalled()
})

test('a later canonical response updates a previously read alias', async () => {
  const repository = createBibliographyRepositoryMock()
  const service = new BibliographyService(repository)
  const pending = createDeferred<BibliographyEntry>()
  const recent = createDeferred<BibliographyEntry>()
  repository.find
    .mockReturnValueOnce(pending.promise)
    .mockReturnValueOnce(recent.promise)

  const first = service.find(alias)
  const second = service.find(canonical)
  pending.resolve(older)
  await expect(first).resolves.toBe(older)
  await expect(service.find(alias)).resolves.toBe(older)
  recent.resolve(newer)
  await expect(second).resolves.toBe(newer)
  await expectFreshReads(service)
  expect(repository.find).toHaveBeenCalledTimes(2)
})

test('evicting both keys cannot give a delayed read a new cache lifetime', async () => {
  const repository = createBibliographyRepositoryMock()
  const service = new BibliographyService(repository)
  const delayed = createDeferred<BibliographyEntry>()
  const entries = Array.from(
    { length: maximumCachedEntries },
    (_, index) => new BibliographyEntry({ id: `other-${index}` }),
  )
  repository.find.mockReturnValueOnce(delayed.promise).mockResolvedValue(newer)
  repository.findMany.mockResolvedValueOnce([]).mockResolvedValueOnce(entries)

  const first = service.find(canonical)
  await service.findManyById([alias])
  await service.findManyById(entries.map(({ id }) => id))
  delayed.resolve(older)
  await expect(first).resolves.toBe(older)
  await expect(service.find(canonical)).resolves.toBe(newer)
  await expectFreshReads(service)
  expect(repository.find).toHaveBeenCalledTimes(4)
})

test('a late alias cannot refresh an expired canonical result', async () => {
  const repository = createBibliographyRepositoryMock()
  const service = new BibliographyService(repository)
  const delayed = createDeferred<BibliographyEntry>()
  repository.find.mockReturnValueOnce(delayed.promise).mockResolvedValue(newer)
  const first = service.find(alias)
  await service.find(canonical)
  const clock = jest
    .spyOn(Date, 'now')
    .mockReturnValue(Date.now() + cacheEntryLifetimeInMilliseconds)
  try {
    repository.find.mockRejectedValueOnce(new Error('offline'))
    await expect(service.find(canonical)).rejects.toThrow('offline')
    delayed.resolve(older)
    await expect(first).resolves.toBe(older)
    await expectFreshReads(service)
    expect(repository.find).toHaveBeenCalledTimes(4)
  } finally {
    clock.mockRestore()
  }
})

test('a late alias fallback preserves the newer interactive read', async () => {
  const repository = createBibliographyRepositoryMock()
  const service = new BibliographyService(repository)
  const started = createDeferred<void>()
  const pending = createDeferred<BibliographyEntry>()
  repository.findMany.mockResolvedValueOnce([])
  repository.find
    .mockImplementationOnce(() => {
      started.resolve()
      return pending.promise
    })
    .mockResolvedValueOnce(newer)

  const original = service.findManyById([alias])
  await started.promise
  await expect(service.find(canonical, 'interactive')).resolves.toBe(newer)
  pending.resolve(older)

  expect((await original).get(alias)).toBe(older)
  await expectFreshReads(service)
  expect(repository.findMany).toHaveBeenCalledTimes(1)
  expect(repository.find).toHaveBeenCalledTimes(2)
  expect(repository.find).toHaveBeenNthCalledWith(1, alias)
  expect(repository.find).toHaveBeenNthCalledWith(2, canonical, 'interactive')
})

test.each([
  { first: alias, second: canonical, fallback: older },
  { first: canonical, second: alias, fallback: newer },
])(
  'a late $first batch cannot replace the newer $second result',
  async ({ first, second, fallback }): Promise<void> => {
    const repository = createBibliographyRepositoryMock()
    const service = new BibliographyService(repository)
    const pending = createDeferred<readonly BibliographyEntry[]>()
    repository.findMany
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(second === alias ? [] : [newer])
    repository.find.mockResolvedValueOnce(fallback)

    const original = service.findManyById([first])
    const current = await service.findManyById([second])
    expect(current.get(second)).toBe(newer)
    pending.resolve([older])

    expect((await original).get(first)).toBe(older)
    await expectFreshReads(service)
    expect(repository.findMany).toHaveBeenCalledTimes(2)
    expect(repository.findMany).toHaveBeenNthCalledWith(1, [first])
    expect(repository.findMany).toHaveBeenNthCalledWith(2, [second])
    expect(repository.find).toHaveBeenCalledTimes(1)
    expect(repository.find).toHaveBeenCalledWith(alias)
  },
)
