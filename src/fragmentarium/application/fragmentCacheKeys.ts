import { stringify } from 'common/utils/queryString'
import { FragmentQuery } from 'query/FragmentQuery'

export const latestQueryCacheKey = 'latest:'
export const provenanceCacheKey = 'provenance:'

export function fragmentKeyPrefix(number: string): string {
  return `${number.length}:${number}:`
}

export function fragmentKey(
  number: string,
  lines?: readonly number[],
  excludeLines?: boolean,
): string {
  return `${fragmentKeyPrefix(number)}${(lines ?? []).join(',')}:${
    excludeLines === true
  }`
}

export function queryKey(fragmentQuery: FragmentQuery): string {
  return `query:${stringify(fragmentQuery)}`
}

export function deleteByPrefix<CacheValue>(
  cache: Map<string, CacheValue>,
  prefix: string,
): void {
  for (const key of cache.keys()) {
    if (key.startsWith(prefix)) {
      cache.delete(key)
    }
  }
}
