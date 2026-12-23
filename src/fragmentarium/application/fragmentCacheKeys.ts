import { stringify } from 'common/utils/queryString'
import { FragmentQuery } from 'query/FragmentQuery'
import { ThumbnailSize } from 'fragmentarium/application/fragmentServicePorts'

export const latestQueryCacheKey = 'latest:'
export const pageQueryPrefix = 'page:'
export const provenanceCacheKey = 'provenance:'

export function fragmentKey(
  number: string,
  lines?: readonly number[],
  excludeLines?: boolean,
): string {
  return `${number.length}:${number}:${(lines ?? []).join(',')}:${
    excludeLines === true
  }`
}

export function queryKey(fragmentQuery: FragmentQuery): string {
  const prefix = fragmentQuery.limit === undefined ? 'query:' : pageQueryPrefix
  return prefix + stringify(fragmentQuery)
}

export function thumbnailKey(number: string, size: ThumbnailSize): string {
  return `${number.length}:${number}:${size}`
}

export function deleteFragmentKeys<CacheValue>(
  cache: Map<string, CacheValue>,
  numbers: ReadonlySet<string>,
): void {
  for (const key of cache.keys()) {
    const separator = key.indexOf(':')
    const length = Number(key.slice(0, separator))
    if (numbers.has(key.slice(separator + 1, separator + 1 + length))) {
      cache.delete(key)
    }
  }
}
