import { CacheEntry, trimCache } from 'common/utils/cache'
import { QueryResult } from 'query/QueryResult'

export default class QueryResultCache extends Map<
  string,
  CacheEntry<QueryResult>
> {
  private readonly pageNumbers = new Map<string, readonly string[]>()

  constructor(
    private readonly invalidate: (number: string) => void,
    private readonly maximumPages: number,
  ) {
    super()
  }

  override clear(): void {
    super.clear()
    this.pageNumbers.clear()
  }

  override set(key: string, entry: CacheEntry<QueryResult>): this {
    if (!key.startsWith('page:')) return super.set(key, entry)
    const previous = this.pageNumbers.get(key) ?? []
    const current = entry.value.items.map(({ museumNumber }) => museumNumber)
    new Set([...previous, ...current]).forEach(this.invalidate)
    this.pageNumbers.delete(key)
    if (current.length) this.pageNumbers.set(key, current)
    trimCache(this.pageNumbers, this.maximumPages)
    return this
  }
}
