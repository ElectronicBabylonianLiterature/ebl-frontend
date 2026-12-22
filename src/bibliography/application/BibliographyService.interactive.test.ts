import BibliographyService from 'bibliography/application/BibliographyService'
import {
  createBibliographyRepositoryMock,
  createDeferred,
} from 'bibliography/application/BibliographyService.testSupport'
import BibliographyEntry from 'bibliography/domain/BibliographyEntry'
import { ApiError } from 'http/ApiClient'

const id = 'RN1'
const entry = new BibliographyEntry({ id, title: 'First edition' })
const updated = new BibliographyEntry({ id, title: 'Second edition' })

test('coalesces interactive lookups and shares completed entries with stored references', async () => {
  const repository = createBibliographyRepositoryMock()
  const service = new BibliographyService(repository)
  const pending = createDeferred<BibliographyEntry>()
  repository.find.mockReturnValueOnce(pending.promise)

  const viewer = service.find(id, 'interactive')
  const editor = service.find(id, 'interactive')
  pending.resolve(entry)

  await expect(viewer).resolves.toBe(entry)
  await expect(editor).resolves.toBe(entry)
  await expect(service.find(id)).resolves.toBe(entry)
  expect((await service.findManyById([id])).get(id)).toBe(entry)
  expect(repository.find).toHaveBeenCalledTimes(1)
  expect(repository.find).toHaveBeenNthCalledWith(1, id, 'interactive')
  expect(repository.findMany).not.toHaveBeenCalled()
})

test('a pending interactive miss cannot silence an ordinary lookup', async () => {
  const repository = createBibliographyRepositoryMock()
  const service = new BibliographyService(repository)
  const miss = new ApiError('Not found', {}, 404)
  const failure = new ApiError('Server error', {}, 500)
  repository.find
    .mockRejectedValueOnce(miss)
    .mockRejectedValueOnce(failure)
    .mockResolvedValueOnce(entry)

  const interactive = service.find(id, 'interactive')
  const ordinary = service.find(id)
  await Promise.all([
    expect(interactive).rejects.toBe(miss),
    expect(ordinary).rejects.toBe(failure),
  ])
  await expect(service.find(id)).resolves.toBe(entry)
  await expect(service.find(id, 'interactive')).resolves.toBe(entry)
  expect(repository.find).toHaveBeenCalledTimes(3)
  expect(repository.find).toHaveBeenNthCalledWith(1, id, 'interactive')
  expect(repository.find).toHaveBeenNthCalledWith(2, id)
  expect(repository.find).toHaveBeenNthCalledWith(3, id)
})

test('a stored reference gets one ordinary fallback while an interactive lookup is pending', async () => {
  const repository = createBibliographyRepositoryMock()
  const service = new BibliographyService(repository)
  const sibling = new BibliographyEntry({ id: 'RN2' })
  const pending = createDeferred<void>()
  const interactiveMiss = new ApiError('Viewer miss', {}, 404)
  const brokenReference = new ApiError('Broken reference', {}, 404)
  const reportError = jest.fn()
  repository.findMany.mockResolvedValueOnce([sibling])
  repository.find
    .mockImplementationOnce(async () => {
      await pending.promise
      throw interactiveMiss
    })
    .mockRejectedValueOnce(brokenReference)

  const viewer = service.find(id, 'interactive')
  const batch = service.findManyById([sibling.id, id, id], reportError)
  const overlap = service.findManyById([id])
  const ordinary = service.find(id)
  expect(repository.findMany).toHaveBeenCalledTimes(1)
  expect(repository.findMany).toHaveBeenCalledWith([id, sibling.id])

  await Promise.all([
    expect(ordinary).rejects.toBe(brokenReference),
    expect(batch).resolves.toEqual(new Map([[sibling.id, sibling]])),
    expect(overlap).resolves.toEqual(new Map()),
  ])
  pending.resolve()
  await expect(viewer).rejects.toBe(interactiveMiss)
  expect(repository.find).toHaveBeenCalledTimes(2)
  expect(repository.find).toHaveBeenNthCalledWith(1, id, 'interactive')
  expect(repository.find).toHaveBeenNthCalledWith(2, id)
  expect(reportError).not.toHaveBeenCalled()
})

test('a direct reader joining a failed batch cannot hide its 404 from later batches', async () => {
  const repository = createBibliographyRepositoryMock()
  const service = new BibliographyService(repository)
  const failure = new ApiError('Batch unavailable', {}, 404)
  repository.findMany.mockRejectedValueOnce(failure)

  const first = service.findManyById([id])
  const direct = service.find(id)
  const second = service.findManyById([id])

  await Promise.all([
    expect(first).rejects.toBe(failure),
    expect(direct).rejects.toBe(failure),
    expect(second).rejects.toBe(failure),
  ])
  expect(repository.findMany).toHaveBeenCalledTimes(1)
  expect(repository.find).not.toHaveBeenCalled()
})

test.each(['direct', 'batch'])(
  'a late interactive lookup cannot replace a newer %s result',
  async (source: string): Promise<void> => {
    const repository = createBibliographyRepositoryMock()
    const service = new BibliographyService(repository)
    const slow = createDeferred<BibliographyEntry>()
    repository.find
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce(updated)
    repository.findMany.mockResolvedValueOnce([updated])

    const viewer = service.find(id, 'interactive')
    const stored =
      source === 'direct'
        ? service.find(id)
        : service.findManyById([id]).then((entries) => entries.get(id))
    const editor = service.find(id, 'interactive')
    await expect(stored).resolves.toBe(updated)
    await expect(editor).resolves.toBe(updated)
    slow.resolve(entry)
    await expect(viewer).resolves.toBe(entry)
    await expect(service.find(id)).resolves.toBe(updated)
    expect(repository.find).toHaveBeenCalledTimes(source === 'direct' ? 2 : 1)
  },
)

test.each(['interactive', 'ordinary'])(
  'a late %s canonical lookup cannot overwrite a newer alias fallback',
  async (mode: string): Promise<void> => {
    const repository = createBibliographyRepositoryMock()
    const service = new BibliographyService(repository)
    const alias = 'RN1971axx'
    const canonical = 'Q123'
    const older = new BibliographyEntry({ id: canonical, title: 'Old title' })
    const newer = new BibliographyEntry({ id: canonical, title: 'Fresh title' })
    const pending = createDeferred<BibliographyEntry>()
    repository.find
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(newer)
    repository.findMany.mockResolvedValueOnce([])

    const interactive = mode === 'interactive'
    const original = interactive
      ? service.find(canonical, 'interactive')
      : service.find(canonical)
    const entries = await service.findManyById([alias])
    expect(entries.get(alias)).toBe(newer)
    await expect(service.find(canonical)).resolves.toBe(newer)

    pending.resolve(older)
    await expect(original).resolves.toBe(older)
    await expect(service.find(alias)).resolves.toBe(newer)
    await expect(service.find(canonical)).resolves.toBe(newer)
    expect(repository.findMany).toHaveBeenCalledTimes(1)
    expect(repository.findMany).toHaveBeenCalledWith([alias])
    expect(repository.find).toHaveBeenCalledTimes(2)
    expect(repository.find).toHaveBeenNthCalledWith(
      1,
      canonical,
      ...(interactive ? ['interactive'] : []),
    )
    expect(repository.find).toHaveBeenNthCalledWith(2, alias)
  },
)

test('a late interactive lookup cannot replace a saved entry', async () => {
  const repository = createBibliographyRepositoryMock()
  const service = new BibliographyService(repository)
  const pending = createDeferred<BibliographyEntry>()
  repository.find.mockReturnValueOnce(pending.promise)
  repository.update.mockResolvedValueOnce(updated)

  const viewer = service.find(id, 'interactive')
  await service.update(updated)
  pending.resolve(entry)

  await expect(viewer).resolves.toBe(entry)
  await expect(service.find(id, 'interactive')).resolves.toBe(updated)
  await expect(service.find(id)).resolves.toBe(updated)
  expect(repository.find).toHaveBeenCalledTimes(1)
})

test('a previous scope cannot populate or evict the current interactive request', async () => {
  const repository = createBibliographyRepositoryMock()
  let scope = 'guest'
  const service = new BibliographyService(repository, () => scope)
  const guest = createDeferred<BibliographyEntry>()
  const reader = createDeferred<BibliographyEntry>()
  repository.find
    .mockReturnValueOnce(guest.promise)
    .mockReturnValueOnce(reader.promise)

  const previous = service.find(id, 'interactive')
  scope = 'reader'
  const current = service.find(id, 'interactive')
  guest.resolve(entry)
  await expect(previous).resolves.toBe(entry)
  const joined = service.find(id, 'interactive')
  reader.resolve(updated)

  await expect(current).resolves.toBe(updated)
  await expect(joined).resolves.toBe(updated)
  await expect(service.find(id)).resolves.toBe(updated)
  expect(repository.find).toHaveBeenCalledTimes(2)
})
