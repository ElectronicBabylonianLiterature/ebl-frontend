import { Fragment } from 'fragmentarium/domain/fragment'
import { fragmentKey } from 'fragmentarium/application/fragmentCacheKeys'
import { hasPrefetchableFullFragment } from 'query/queryItemRenderReady'
import fragmentPreviewLookup from 'query/fragmentPreviewLookup'
import { QueryResult } from 'query/QueryResult'

interface PrefetchCache {
  readonly currentGeneration: number
  storePrefetchedFragments(queryResult: QueryResult): void
}

export function prefetchFrom(
  cache: PrefetchCache,
  queryResultRequest: Promise<QueryResult>,
): Promise<QueryResult> {
  const queryGeneration = cache.currentGeneration

  return queryResultRequest.then((queryResult) => {
    if (queryGeneration === cache.currentGeneration) {
      cache.storePrefetchedFragments(queryResult)
    }
    return queryResult
  })
}

const prefetchedFragmentLinesToShow = 3

export function storePrefetchedFragment(
  fragments: Map<string, Fragment>,
  queryItem: QueryResult['items'][number],
): void {
  if (!hasPrefetchableFullFragment(queryItem)) {
    return
  }

  const prefetchedFragment = queryItem.fragment
  const { lines, excludeLines } = fragmentPreviewLookup(
    queryItem.matchingLines,
    prefetchedFragmentLinesToShow,
  )

  fragments.set(
    fragmentKey(queryItem.museumNumber, lines, excludeLines),
    prefetchedFragment,
  )
  fragments.set(fragmentKey(queryItem.museumNumber), prefetchedFragment)
}
