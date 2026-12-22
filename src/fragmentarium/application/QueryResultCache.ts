import { CacheEntry, trimCache } from 'common/utils/cache'
import { shareInFlight } from 'common/utils/getOrFetchCachedValue'
import { pageQueryPrefix } from 'fragmentarium/application/fragmentCacheKeys'
import { ScopedCache } from 'fragmentarium/application/scopedCache'
import { QueryResult } from 'query/QueryResult'

export default class QueryResultCache {
  private readonly results = new Map<string, CacheEntry<QueryResult>>()
  private readonly requests = new Map<string, Promise<QueryResult>>()
  private readonly pageNumbers = new Map<string, readonly string[]>()

  constructor(
    private readonly scoped: ScopedCache,
    private readonly invalidate: (numbers: ReadonlySet<string>) => void,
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
    if (!key.startsWith(pageQueryPrefix)) {
      return this.scoped.getOrFetch(
        this.results,
        this.requests,
        key,
        this.maximumPages,
        fetchValue,
      )
    }

    this.scoped.clearWhenScopeChanges()
    return shareInFlight(this.requests, key, fetchValue, (result) =>
      this.refreshPage(key, result),
    )
  }

  private refreshPage(key: string, result: QueryResult): void {
    const previous = this.pageNumbers.get(key) ?? []
    const current = result.items.map(({ museumNumber }) => museumNumber)
    this.invalidate(new Set([...previous, ...current]))
    this.pageNumbers.delete(key)
    if (current.length) this.pageNumbers.set(key, current)
    trimCache(this.pageNumbers, this.maximumPages)
  }
}
