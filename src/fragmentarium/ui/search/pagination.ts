import _ from 'lodash'
import { parse, stringify } from 'common/utils/queryString'
import isNonNegativeInteger from 'common/utils/isNonNegativeInteger'
import { FragmentQuery, FragmentSearchCriteria } from 'query/FragmentQuery'

export const paginationURLParam = 'paginationIndex'
export const pageSizeURLParam = 'limit'
export const corpusPaginationURLParam = 'corpusPaginationIndex'
export const corpusPageSizeURLParam = 'corpusLimit'
export const RESULTS_PER_PAGE = 50
export const RESULT_PAGE_SIZES = [25, 50, 100] as const

export type SearchPagination = {
  readonly pageIndex: number
  readonly pageSize: number
}

export function getRequestedPaginationIndex(
  search: string,
  param = paginationURLParam,
): number | undefined {
  const paginationIndex = new URLSearchParams(search).get(param)
  const parsedPaginationIndex =
    paginationIndex === null || paginationIndex.trim() === ''
      ? Number.NaN
      : Number(paginationIndex)

  return isNonNegativeInteger(parsedPaginationIndex)
    ? parsedPaginationIndex
    : undefined
}

function updateRawSearchParams(
  search: string,
  updates: ReadonlyMap<string, string>,
): string {
  const params = search.replace(/^\?/, '').split('&').filter(Boolean)
  const usedKeys = new Set<string>()

  const nextParams = params.flatMap((searchParam) => {
    const [encodedKey] = searchParam.split('=')
    const updateKey = new URLSearchParams(`key=${encodedKey}`).get('key')

    if (!updateKey || !updates.has(updateKey)) {
      return [searchParam]
    }

    if (usedKeys.has(updateKey)) {
      return []
    }

    usedKeys.add(updateKey)
    return [
      `${encodeURIComponent(updateKey)}=${encodeURIComponent(
        updates.get(updateKey) as string,
      )}`,
    ]
  })

  updates.forEach((value, key) => {
    if (!usedKeys.has(key)) {
      nextParams.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`)
    }
  })

  return nextParams.join('&')
}

export function updatePaginationSearchParam(
  search: string,
  param: string,
  index: number,
): string {
  return updateRawSearchParams(search, new Map([[param, index.toString()]]))
}

export function getPageIndex(
  search: string,
  param = paginationURLParam,
): number {
  return getRequestedPaginationIndex(search, param) ?? 0
}

export function getValidatedPageSize(
  value: number | string | null | undefined,
): number {
  const parsedValue = Number(value)
  return RESULT_PAGE_SIZES.includes(
    parsedValue as (typeof RESULT_PAGE_SIZES)[number],
  )
    ? parsedValue
    : RESULTS_PER_PAGE
}

function getMaxNavigablePageIndex(pageSize: number): number {
  return Math.floor((Number.MAX_SAFE_INTEGER - pageSize - 1) / pageSize)
}

export function parseSearchPagination(
  search: string,
  indexParam = paginationURLParam,
  sizeParam = pageSizeURLParam,
): SearchPagination {
  const pageSize = getValidatedPageSize(
    new URLSearchParams(search).get(sizeParam),
  )
  const pageIndex = getPageIndex(search, indexParam)
  return {
    pageIndex: pageIndex <= getMaxNavigablePageIndex(pageSize) ? pageIndex : 0,
    pageSize,
  }
}

export function parseSearchCriteria(search: string): FragmentSearchCriteria {
  return _.omit(parse(search, { decode: true }), [
    paginationURLParam,
    pageSizeURLParam,
    corpusPaginationURLParam,
    corpusPageSizeURLParam,
    'offset',
    'count',
  ]) as FragmentSearchCriteria
}

export function hasSearchCriteria(search: string): boolean {
  return !_.isEmpty(parseSearchCriteria(search))
}

export function isLineQuery(fragmentQuery: FragmentSearchCriteria): boolean {
  return Boolean(fragmentQuery.lemmas || fragmentQuery.transliteration)
}

export function createPageRequest({ pageIndex, pageSize }: SearchPagination): {
  limit: number
  offset: number
} {
  return { limit: pageSize + 1, offset: pageIndex * pageSize }
}

export function createPagedFragmentQuery(
  fragmentQuery: FragmentSearchCriteria,
  pagination: SearchPagination,
): FragmentQuery {
  return {
    ...fragmentQuery,
    ...createPageRequest(pagination),
    count: 'exact',
  }
}

export function fragmentPageKey(
  criteria: FragmentSearchCriteria,
  pagination: SearchPagination,
): string {
  return stringify(createPagedFragmentQuery(criteria, pagination))
}

export function hasNextPageAfter(
  items: readonly unknown[],
  pageSize: number,
  reportedHasNextPage: boolean | null | undefined,
): boolean {
  return reportedHasNextPage === true || items.length > pageSize
}

export function getLastPageIndex(
  totalDocuments: number | null | undefined,
  pageSize: number,
): number | null {
  if (
    typeof totalDocuments !== 'number' ||
    !Number.isSafeInteger(totalDocuments) ||
    totalDocuments < 0
  ) {
    return null
  }
  const lastPageIndex = Math.max(0, Math.ceil(totalDocuments / pageSize) - 1)
  return lastPageIndex <= getMaxNavigablePageIndex(pageSize)
    ? lastPageIndex
    : null
}

export function getNumberedPageIndexes(
  activePage: number,
  lastPage: number,
): readonly (number | 'ellipsis')[] {
  const pages = new Set([0, lastPage])
  const start = Math.max(0, Math.min(activePage - 1, lastPage - 3))
  const end = Math.min(lastPage, Math.max(activePage + 1, 3))

  for (let page = start; page <= end; page += 1) {
    pages.add(page)
  }

  const sorted = [...pages].sort((first, second) => first - second)
  return sorted.flatMap((page, index): (number | 'ellipsis')[] => {
    const missingPages = index > 0 ? page - sorted[index - 1] - 1 : 0
    if (missingPages === 0) {
      return [page]
    }
    return [missingPages === 1 ? page - 1 : 'ellipsis', page]
  })
}

export function updatePageSizeSearchParam(
  search: string,
  limit: number,
  indexParam = paginationURLParam,
  sizeParam = pageSizeURLParam,
): string {
  return updateRawSearchParams(
    search,
    new Map([
      [sizeParam, String(getValidatedPageSize(limit))],
      [indexParam, '0'],
    ]),
  )
}
