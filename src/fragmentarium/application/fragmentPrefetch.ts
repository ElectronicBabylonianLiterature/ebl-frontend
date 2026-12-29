import { CacheEntry, setCachedValue } from 'common/utils/cache'
import { fragmentKey } from 'fragmentarium/application/fragmentCacheKeys'
import { cacheEntryLifetimeInMilliseconds } from 'fragmentarium/application/scopedCache'
import { Fragment } from 'fragmentarium/domain/fragment'
import fragmentPreviewLookup from 'query/fragmentPreviewLookup'
import { QueryResult } from 'query/QueryResult'
import { hasPrefetchableFullFragment } from 'query/queryItemRenderReady'

const prefetchedFragmentLinesToShow = 3

export function prefetchFrom(
  cache: Map<string, CacheEntry<Fragment>>,
  result: QueryResult,
  maximumFragments: number,
): void {
  for (const item of result.items) {
    if (!hasPrefetchableFullFragment(item)) continue
    const { lines, excludeLines } = fragmentPreviewLookup(
      item.matchingLines,
      prefetchedFragmentLinesToShow,
    )
    const keys = [
      fragmentKey(item.museumNumber, lines, excludeLines),
      fragmentKey(item.museumNumber),
    ]
    for (const key of keys) {
      setCachedValue({
        cache,
        key,
        value: item.fragment,
        maximumCacheSize: maximumFragments * keys.length,
        cacheEntryLifetimeInMilliseconds,
      })
    }
  }
}
