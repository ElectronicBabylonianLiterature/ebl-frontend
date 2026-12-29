import {
  createScopedService,
  fragmentRepository,
  number,
  query,
  setupCacheTest,
} from 'fragmentarium/application/fragmentServiceCache.testSupport'
import { FragmentQuery } from 'query/FragmentQuery'
import { QueryResult } from 'query/QueryResult'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import { fragmentFactory } from 'test-support/fragment-fixtures'

const page = { ...query, limit: 10, offset: 0 }

function withDetails(summary: QueryResult, description: string): QueryResult {
  const fragment = fragmentFactory.build({ number, description })
  return {
    ...summary,
    items: [{ ...summary.items[0], matchingLines: [1, 2, 3, 4], fragment }],
  }
}

test('joining queryLatest after refresh cannot restore stale details', async () => {
  const { service, queryResult } = setupCacheTest()
  const pending = deferred<QueryResult>()
  const older = withDetails(queryResult, 'older')
  const fresh = fragmentFactory.build({ number, description: 'fresh' })
  fragmentRepository.queryLatest.mockReturnValueOnce(pending.promise)
  fragmentRepository.query.mockResolvedValueOnce(queryResult)
  fragmentRepository.find
    .mockResolvedValueOnce(fresh)
    .mockResolvedValueOnce(fresh)

  const first = service.queryLatest()
  await service.query(page)
  const joined = service.queryLatest()
  pending.resolve(older)

  await expect(Promise.all([first, joined])).resolves.toEqual([older, older])
  expect(fragmentRepository.queryLatest).toHaveBeenCalledTimes(1)
  await expect(service.find(number)).resolves.toMatchObject({
    description: 'fresh',
  })
  await expect(service.find(number, [1, 2, 3], false)).resolves.toMatchObject({
    description: 'fresh',
  })
  expect(fragmentRepository.find).toHaveBeenCalledTimes(2)
})

test('a late search preserves the latest prefetch after refresh', async () => {
  const { service, queryResult } = setupCacheTest()
  const pending = deferred<QueryResult>()
  fragmentRepository.query
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(queryResult)
  fragmentRepository.queryLatest.mockResolvedValueOnce(
    withDetails(queryResult, 'latest'),
  )

  const earlier = service.query(query)
  await service.query(page)
  await service.queryLatest()
  pending.resolve(withDetails(queryResult, 'older'))
  await earlier

  await expect(service.find(number)).resolves.toMatchObject({
    description: 'latest',
  })
  expect(fragmentRepository.find).not.toHaveBeenCalled()
})

test.each<[string, FragmentQuery, FragmentQuery]>([
  ['unpaged', query, page],
  ['paged', page, query],
  ['same unpaged key', query, query],
  ['same page key', page, page],
])('a late %s result cannot cross scopes', async (_, prior, current) => {
  const { queryResult } = setupCacheTest()
  let scope = 'authenticated:user'
  const service = createScopedService(() => scope)
  const pending = deferred<QueryResult>()
  const restricted = withDetails(queryResult, 'restricted')
  fragmentRepository.query
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(withDetails(queryResult, 'public'))

  const earlier = service.query(prior)
  scope = 'guest'
  const later = service.query(current)
  expect(fragmentRepository.query).toHaveBeenCalledTimes(2)
  await later
  pending.resolve(restricted)
  await expect(earlier).resolves.toEqual(restricted)

  await expect(service.find(number)).resolves.toMatchObject({
    description: 'public',
  })
  expect(fragmentRepository.find).not.toHaveBeenCalled()
})
