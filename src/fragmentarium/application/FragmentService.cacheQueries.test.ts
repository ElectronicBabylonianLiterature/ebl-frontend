import { FragmentQuery } from 'query/FragmentQuery'
import FragmentService from 'fragmentarium/application/FragmentService'
import { Fragment } from 'fragmentarium/domain/fragment'
import { QueryResult } from 'query/QueryResult'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import {
  createScopedService,
  edition,
  fragmentRepository,
  number,
  query,
  reorderedQuery,
  setupCacheTest,
  withExpiredCacheTimestamp,
} from 'fragmentarium/application/fragmentServiceCache.testSupport'

let service: FragmentService
let cachedFragment: Fragment
let queryResult: QueryResult
let updatedQueryResult: QueryResult

beforeEach(() => {
  ;({ service, cachedFragment, queryResult, updatedQueryResult } =
    setupCacheTest())
})

describe('query result caching', () => {
  const page = { ...query, limit: 10, offset: 0 }
  test.each<[string, FragmentQuery]>([
    ['Library page', page],
    [
      'Dictionary examples',
      { lemmas: query.lemmas, limit: 10, count: 'exact' },
    ],
  ])('revalidates %s and shares concurrent requests', async (_, request) => {
    fragmentRepository.query
      .mockResolvedValueOnce(queryResult)
      .mockResolvedValueOnce(updatedQueryResult)

    const first = service.query(request)
    const concurrent = service.query(request)
    await expect(first).resolves.toEqual(queryResult)
    await expect(concurrent).resolves.toEqual(queryResult)
    await expect(service.query(request)).resolves.toEqual(updatedQueryResult)
    expect(fragmentRepository.query).toHaveBeenCalledTimes(2)
  })

  test('drops stale expanded text when a fresh page includes that fragment', async () => {
    fragmentRepository.find.mockResolvedValue(cachedFragment)
    fragmentRepository.query.mockResolvedValue(queryResult)
    await service.find(number)
    await service.query(page)
    await service.find(number)
    expect(fragmentRepository.find).toHaveBeenCalledTimes(2)
  })

  test('rechecks removed fragments after an unrelated edit and keeps the edit cached', async () => {
    const edited = fragmentFactory.build({ number: 'K.2' })
    fragmentRepository.updateEdition.mockResolvedValueOnce(edited)
    fragmentRepository.query
      .mockResolvedValueOnce(queryResult)
      .mockResolvedValueOnce(updatedQueryResult)
    fragmentRepository.find
      .mockResolvedValueOnce(cachedFragment)
      .mockRejectedValueOnce(new Error('access denied'))

    await service.query(page)
    await service.find(number)
    await service.updateEdition(edited.number, edition)
    await service.find(number)
    await service.query({ ...reorderedQuery, limit: 10, offset: 0 })

    await expect(service.find(edited.number)).resolves.toMatchObject({
      number: edited.number,
    })
    await expect(service.find(number)).rejects.toThrow('access denied')
    expect(fragmentRepository.find).toHaveBeenCalledTimes(2)
  })

  test('a page that resolves after an edit cannot evict the updated fragment', async () => {
    const pending = deferred<QueryResult>()
    fragmentRepository.query.mockReturnValueOnce(pending.promise)
    fragmentRepository.updateEdition.mockResolvedValueOnce(cachedFragment)
    const request = service.query(page)
    const edited = await service.updateEdition(number, edition)
    pending.resolve(queryResult)
    await request
    await expect(service.find(number)).resolves.toBe(edited)
    expect(fragmentRepository.find).not.toHaveBeenCalled()
  })

  test('forgets previous page membership when the cache scope changes', async () => {
    let scope = 'guest'
    const scoped = createScopedService(() => scope)
    fragmentRepository.query
      .mockResolvedValueOnce(queryResult)
      .mockResolvedValueOnce(updatedQueryResult)
    fragmentRepository.find.mockResolvedValue(cachedFragment)
    await scoped.query(page)
    scope = 'authenticated:user'
    await scoped.find(number)
    await scoped.query(page)
    await scoped.find(number)
    expect(fragmentRepository.find).toHaveBeenCalledTimes(1)
  })

  test('caches completed query results', async () => {
    fragmentRepository.query.mockReturnValue(Promise.resolve(queryResult))

    await expect(service.query(query)).resolves.toEqual(queryResult)
    await expect(service.query(query)).resolves.toEqual(queryResult)

    expect(fragmentRepository.query).toHaveBeenCalledTimes(1)
  })

  test('serves prefetched fragments from regular query results', async () => {
    const queryResultWithPrefetchedFragment: QueryResult = {
      items: [
        {
          museumNumber: number,
          matchingLines: [1, 2, 3, 4],
          matchCount: 1,
          fragment: cachedFragment,
        } as QueryResult['items'][number],
      ],
      matchCountTotal: 1,
    }

    fragmentRepository.query.mockReturnValue(
      Promise.resolve(queryResultWithPrefetchedFragment),
    )

    await expect(service.query(query)).resolves.toEqual(
      queryResultWithPrefetchedFragment,
    )
    await expect(service.find(number, [1, 2, 3], false)).resolves.toMatchObject(
      {
        number: cachedFragment.number,
      },
    )

    expect(fragmentRepository.find).toHaveBeenCalledTimes(0)
  })

  test('serves prefetched fragments when matching lines repeat', async () => {
    fragmentRepository.query.mockReturnValue(
      Promise.resolve({
        items: [
          {
            museumNumber: number,
            matchingLines: [5, 1, 5, 6],
            matchCount: 1,
            fragment: cachedFragment,
          } as QueryResult['items'][number],
        ],
        matchCountTotal: 1,
      }),
    )

    await service.query(query)
    await expect(service.find(number, [5, 1, 6], false)).resolves.toMatchObject(
      { number: cachedFragment.number },
    )

    expect(fragmentRepository.find).toHaveBeenCalledTimes(0)
  })

  test('refreshes expired query results', async () => {
    fragmentRepository.query
      .mockReturnValueOnce(Promise.resolve(queryResult))
      .mockReturnValueOnce(Promise.resolve(updatedQueryResult))

    await withExpiredCacheTimestamp(async (expireCache) => {
      await expect(service.query(query)).resolves.toEqual(queryResult)
      expireCache()
      await expect(service.query(query)).resolves.toEqual(updatedQueryResult)
    })

    expect(fragmentRepository.query).toHaveBeenCalledTimes(2)
  })

  test('evicts oldest query cache entry when max size is exceeded', async () => {
    fragmentRepository.query.mockImplementation(
      (fragmentQuery: FragmentQuery) =>
        Promise.resolve({
          items: [
            {
              museumNumber: fragmentQuery.number ?? number,
              matchingLines: [],
              matchCount: 1,
            },
          ],
          matchCountTotal: 1,
        }),
    )

    for (let index = 0; index <= 250; index += 1) {
      await service.query({ number: `K.${index}` })
    }

    await service.query({ number: 'K.0' })

    expect(fragmentRepository.query).toHaveBeenCalledTimes(252)
  })

  test('shares in-flight query requests by stable query key', async () => {
    fragmentRepository.query.mockReturnValue(Promise.resolve(queryResult))

    const firstResult = service.query(query)
    const secondResult = service.query(reorderedQuery)

    await expect(firstResult).resolves.toEqual(queryResult)
    await expect(secondResult).resolves.toEqual(queryResult)

    expect(fragmentRepository.query).toHaveBeenCalledTimes(1)
  })

  test.each([query, page])(
    're-requests after an in-flight query has failed: %p',
    async (request) => {
      const failure = new Error('network down')

      fragmentRepository.query
        .mockRejectedValueOnce(failure)
        .mockResolvedValueOnce(updatedQueryResult)

      await expect(service.query(request)).rejects.toThrow(failure)
      await expect(service.query(request)).resolves.toEqual(updatedQueryResult)

      expect(fragmentRepository.query).toHaveBeenCalledTimes(2)
    },
  )
})
