import { CacheEntry } from 'common/utils/cache'
import { QueryResult } from 'query/QueryResult'

export default class QueryResultCache extends Map<
  string,
  CacheEntry<QueryResult>
> {
  constructor(private readonly invalidate: (number: string) => void) {
    super()
  }

  override set(key: string, entry: CacheEntry<QueryResult>): this {
    if (!key.startsWith('page:')) return super.set(key, entry)
    entry.value.items.forEach(({ museumNumber }) =>
      this.invalidate(museumNumber),
    )
    return this
  }
}
