import { Fragment } from 'fragmentarium/domain/fragment'
import { Genres } from 'fragmentarium/domain/Genres'
import { ThumbnailBlob } from 'fragmentarium/application/fragmentServicePorts'
import {
  createScopedService,
  fragmentRepository,
  imageRepository,
  number,
  query,
  setupCacheTest,
} from 'fragmentarium/application/fragmentServiceCache.testSupport'
import { emptyAnnotationSpans } from 'fragmentarium/ui/text-annotation/annotationSpan'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import ReferenceInjector from 'transliteration/application/ReferenceInjector'
import { Text } from 'transliteration/domain/text'

afterEach(() => jest.restoreAllMocks())

const genres = new Genres([])

it.each(['ordinary', 'annotation'])(
  'keeps a late %s save out of the next session',
  async (kind) => {
    const { cachedFragment, updatedFragment } = setupCacheTest()
    let scope = 'first'
    const service = createScopedService(() => scope)
    const pending = deferred<Fragment>()
    fragmentRepository.updateGenres.mockReturnValue(pending.promise)
    fragmentRepository.updateNamedEntityAnnotations.mockReturnValue(
      pending.promise,
    )
    fragmentRepository.find.mockResolvedValue(cachedFragment)
    const save =
      kind === 'ordinary'
        ? service.updateGenres(number, genres)
        : service.updateNamedEntityAnnotations(number, emptyAnnotationSpans)
    scope = 'second'
    pending.resolve(updatedFragment)
    await save
    expect(await service.find(number)).toEqual(cachedFragment)
    expect(fragmentRepository.find).toHaveBeenCalledTimes(1)
  },
)

it.each(['ordinary', 'annotation'])(
  'invalidates after a persisted %s edit even if enrichment fails',
  async (kind) => {
    const {
      service,
      queryResult,
      updatedQueryResult,
      cachedFragment,
      updatedFragment,
    } = setupCacheTest()
    fragmentRepository.query
      .mockResolvedValueOnce(queryResult)
      .mockResolvedValue(updatedQueryResult)
    fragmentRepository.find
      .mockResolvedValueOnce(cachedFragment)
      .mockResolvedValue(updatedFragment)
    await service.query(query)
    await service.find(number)
    const failure = new Error('References unavailable')
    jest
      .spyOn(ReferenceInjector.prototype, 'injectReferencesToText')
      .mockRejectedValueOnce(failure)
    if (kind === 'ordinary') {
      fragmentRepository.updateGenres.mockResolvedValue(updatedFragment)
      await expect(service.updateGenres(number, genres)).rejects.toBe(failure)
    } else {
      fragmentRepository.updateNamedEntityAnnotations.mockResolvedValue(
        updatedFragment,
      )
      await expect(
        service.updateNamedEntityAnnotations(number, emptyAnnotationSpans),
      ).resolves.toEqual({
        fragment: updatedFragment,
        refreshError: failure,
      })
    }
    expect(await service.query(query)).toEqual(updatedQueryResult)
    expect(await service.find(number)).toEqual(updatedFragment)
    expect(fragmentRepository.find).toHaveBeenCalledTimes(2)
  },
)

it('drops enrichment completed after a permission change', async () => {
  const { cachedFragment, updatedFragment } = setupCacheTest()
  let scope = 'first'
  const service = createScopedService(() => scope)
  const enrichment = deferred<Text>()
  const started = deferred<void>()
  jest
    .spyOn(ReferenceInjector.prototype, 'injectReferencesToText')
    .mockImplementationOnce(() => {
      started.resolve()
      return enrichment.promise
    })
  fragmentRepository.updateGenres.mockResolvedValue(updatedFragment)
  fragmentRepository.find.mockResolvedValue(cachedFragment)
  const save = service.updateGenres(number, genres)
  await started.promise
  scope = 'second'
  enrichment.resolve(updatedFragment.text)
  await save
  expect(await service.find(number)).toEqual(cachedFragment)
  expect(fragmentRepository.find).toHaveBeenCalledTimes(1)
})

it('keeps completed results when persistence fails', async () => {
  const { service, queryResult } = setupCacheTest()
  fragmentRepository.query.mockResolvedValue(queryResult)
  await service.query(query)
  fragmentRepository.updateGenres.mockRejectedValue(new Error('Save failed'))
  await expect(service.updateGenres(number, genres)).rejects.toThrow(
    'Save failed',
  )
  expect(await service.query(query)).toEqual(queryResult)
  expect(fragmentRepository.query).toHaveBeenCalledTimes(1)
})

it('rechecks detail access after an edit changes the fragment scopes', async () => {
  const { service, cachedFragment, updatedFragment } = setupCacheTest()
  fragmentRepository.find
    .mockResolvedValueOnce(cachedFragment)
    .mockRejectedValue(new Error('Access denied'))
  await service.find(number)
  fragmentRepository.updateScopes.mockResolvedValue(updatedFragment)
  await service.updateScopes(number, ['B'])
  await expect(service.find(number)).rejects.toThrow()
  expect(fragmentRepository.find).toHaveBeenCalledTimes(2)
})

it('drops cached and outstanding thumbnails when fragment access changes', async () => {
  const { service, cachedFragment, updatedFragment } = setupCacheTest()
  const pending = deferred<ThumbnailBlob>()
  const old = { blob: new Blob(['old']) }
  imageRepository.findThumbnail
    .mockResolvedValueOnce(old)
    .mockReturnValueOnce(pending.promise)
    .mockRejectedValue(new Error('Access denied'))
  await service.findThumbnail(cachedFragment, 'small')
  const inFlight = service.findThumbnail(cachedFragment, 'large')
  fragmentRepository.updateScopes.mockResolvedValue(updatedFragment)
  await service.updateScopes(number, ['B'])
  pending.resolve(old)
  await inFlight
  await expect(service.findThumbnail(cachedFragment, 'small')).rejects.toThrow(
    'Access denied',
  )
  await expect(service.findThumbnail(cachedFragment, 'large')).rejects.toThrow(
    'Access denied',
  )
  expect(imageRepository.findThumbnail).toHaveBeenCalledTimes(4)
})
