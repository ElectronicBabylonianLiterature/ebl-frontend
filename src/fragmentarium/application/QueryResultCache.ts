import { CacheEntry, getCachedValue, setCachedValue } from 'common/utils/cache'
import { shareInFlight } from 'common/utils/getOrFetchCachedValue'
import { pageQueryPrefix } from 'fragmentarium/application/fragmentCacheKeys'
import {
  cacheEntryLifetimeInMilliseconds,
  ScopedCache,
} from 'fragmentarium/application/scopedCache'
import { QueryResult } from 'query/QueryResult'

export default class QueryResultCache {
  private readonly results = new Map<string, CacheEntry<QueryResult>>()
  private readonly requests = new Map<string, Promise<QueryResult>>()
  private readonly pageNumbers = new Map<string, readonly string[]>()
  private prefetchGeneration = 0

  constructor(
    private readonly scoped: ScopedCache,
    private readonly invalidate: (numbers: ReadonlySet<string>) => void,
    private readonly prefetch: (result: QueryResult) => void,
    private readonly maximumPages: number,
  ) {
    scoped.register(this.results)
    scoped.register(this.requests)
    scoped.register(this.pageNumbers)
  }

  clearResults(): void {
    this.results.clear()
    this.requests.clear()
  }

  getOrFetch(
    key: string,
    fetchValue: () => Promise<QueryResult>,
  ): Promise<QueryResult> {
    this.scoped.clearWhenScopeChanges()
    const cached = getCachedValue(this.results, key)
    if (cached) return Promise.resolve(cached)

    const generation = this.prefetchGeneration
    return shareInFlight(this.requests, key, fetchValue, (result) => {
      const canPrefetch = generation === this.prefetchGeneration
      if (key.startsWith(pageQueryPrefix)) {
        this.refreshPage(key, result)
      } else {
        setCachedValue({
          cache: this.results,
          key,
          value: result,
          maximumCacheSize: this.maximumPages,
          cacheEntryLifetimeInMilliseconds,
        })
      }
      if (canPrefetch) this.prefetch(result)
    })
  }

  private refreshPage(key: string, result: QueryResult): void {
    const previous = this.pageNumbers.get(key) ?? []
    const current = result.items.map(({ museumNumber }) => museumNumber)
    const affected = new Set([...previous, ...current])
    this.pageNumbers.delete(key)
    if (current.length) this.pageNumbers.set(key, current)
    const oldest = this.pageNumbers.entries().next().value
    if (oldest && this.pageNumbers.size > this.maximumPages) {
      this.pageNumbers.delete(oldest[0])
      for (const number of oldest[1]) affected.add(number)
    }
    if (affected.size) this.prefetchGeneration += 1
    this.invalidate(affected)
  }
}
