import FragmentService from 'fragmentarium/application/FragmentService'
import { maximumCachedQueryResults } from 'fragmentarium/application/fragmentCache'
import {
  fragmentRepository,
  number,
  query,
  reorderedQuery,
  setupCacheTest,
} from 'fragmentarium/application/fragmentServiceCache.testSupport'
import { QueryResult } from 'query/QueryResult'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import { fragmentFactory } from 'test-support/fragment-fixtures'

const page = { ...query, limit: 10, offset: 0 }

function fullResult(description: string): QueryResult {
  const matchingLines = [3, 1, 3, 7]
  const fragment = fragmentFactory.build({ number, description })
  const matchCount = matchingLines.length
  return {
    items: [{ museumNumber: number, matchingLines, matchCount, fragment }],
    matchCountTotal: matchCount,
  }
}

function provideFreshDetails(): void {
  const fresh = fragmentFactory.build({ number, description: 'fresh detail' })
  fragmentRepository.find
    .mockResolvedValueOnce(fresh)
    .mockResolvedValueOnce(fresh)
}

async function expectDetails(
  service: FragmentService,
  description: string,
): Promise<void> {
  const expected = { number, description }
  await expect(service.find(number)).resolves.toMatchObject(expected)
  await expect(service.find(number, [3, 1, 7], false)).resolves.toMatchObject(
    expected,
  )
}

test.each(['retained', 'removed'])(
  'a delayed full query cannot restore a %s page member after refresh',
  async (membership: string): Promise<void> => {
    const { service, queryResult, updatedQueryResult } = setupCacheTest()
    const pending = deferred<QueryResult>()
    const unrelated = fragmentFactory.build({ number: 'K.2' })
    fragmentRepository.find.mockResolvedValueOnce(unrelated)
    provideFreshDetails()
    fragmentRepository.query
      .mockResolvedValueOnce(queryResult)
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce(
        membership === 'retained' ? queryResult : updatedQueryResult,
      )

    await service.query(page)
    const saved = await service.find(unrelated.number)
    const original = service.query(query)
    await service.query(page)
    expect(fragmentRepository.query).toHaveBeenCalledTimes(3)
    pending.resolve(fullResult('older response'))
    await expect(original).resolves.toMatchObject({
      items: [{ fragment: { description: 'older response' } }],
    })

    await expect(service.find(unrelated.number)).resolves.toBe(saved)
    expect(fragmentRepository.find).toHaveBeenCalledTimes(1)
    await expectDetails(service, 'fresh detail')
    expect(fragmentRepository.find).toHaveBeenCalledTimes(3)
  },
)

test('evicting page membership also expires the associated details', async () => {
  const { service, queryResult, updatedQueryResult } = setupCacheTest()
  const other = { ...queryResult.items[0], museumNumber: 'K.2' }
  fragmentRepository.query
    .mockResolvedValueOnce(queryResult)
    .mockResolvedValue({ ...queryResult, items: [other] })
  fragmentRepository.find.mockResolvedValueOnce(
    fragmentFactory.build({ number }),
  )
  provideFreshDetails()

  await service.query(page)
  await service.find(number)
  for (let index = 1; index <= maximumCachedQueryResults; index += 1) {
    await service.query({ ...page, offset: index * page.limit })
  }
  fragmentRepository.query.mockResolvedValueOnce(updatedQueryResult)
  await service.query(page)
  await expectDetails(service, 'fresh detail')
  expect(fragmentRepository.find).toHaveBeenCalledTimes(3)
})

test('a failed refresh preserves membership until a successful retry', async () => {
  const { service, queryResult, updatedQueryResult } = setupCacheTest()
  const failure = new Error('network down')
  fragmentRepository.query
    .mockResolvedValueOnce(queryResult)
    .mockRejectedValueOnce(failure)
    .mockResolvedValueOnce(updatedQueryResult)
  fragmentRepository.find.mockResolvedValueOnce(
    fragmentFactory.build({ number }),
  )
  provideFreshDetails()

  await service.query(page)
  const previous = await service.find(number)
  const attempts = await Promise.allSettled([
    service.query(page),
    service.query(page),
  ])
  expect(attempts).toEqual(
    Array(2).fill({ status: 'rejected', reason: failure }),
  )
  await expect(service.find(number)).resolves.toBe(previous)
  await service.query(page)
  expect(fragmentRepository.query).toHaveBeenCalledTimes(3)
  await expectDetails(service, 'fresh detail')
})

test('cached query replay cannot restore stale details', async () => {
  const { service, queryResult } = setupCacheTest()
  const stale = fullResult('cached result')
  fragmentRepository.query
    .mockResolvedValueOnce(stale)
    .mockResolvedValueOnce(queryResult)
  provideFreshDetails()

  await service.query(query)
  await service.query(page)
  await expect(service.query(reorderedQuery)).resolves.toEqual(stale)
  expect(fragmentRepository.query).toHaveBeenCalledTimes(2)
  await expectDetails(service, 'fresh detail')
  expect(fragmentRepository.find).toHaveBeenCalledTimes(2)
})

test('joining an old query preserves the fresh page prefetch', async () => {
  const { service } = setupCacheTest()
  const pending = deferred<QueryResult>()
  fragmentRepository.query
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce(fullResult('fresh page'))

  const original = service.query(query)
  await service.query(page)
  const joined = service.query(reorderedQuery)
  const stale = fullResult('older response')
  pending.resolve(stale)
  await expect(original).resolves.toEqual(stale)
  await expect(joined).resolves.toEqual(stale)
  expect(fragmentRepository.query).toHaveBeenCalledTimes(2)

  await expectDetails(service, 'fresh page')
  expect(fragmentRepository.find).not.toHaveBeenCalled()
})

test('a fresh unpaged query can prefetch after a page refresh', async () => {
  const { service, queryResult } = setupCacheTest()
  fragmentRepository.query
    .mockResolvedValueOnce(queryResult)
    .mockResolvedValueOnce(fullResult('fresh query'))

  await service.query(page)
  await service.query(query)
  await expectDetails(service, 'fresh query')
  expect(fragmentRepository.find).not.toHaveBeenCalled()
})
