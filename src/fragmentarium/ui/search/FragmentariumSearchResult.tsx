import React from 'react'
import _ from 'lodash'
import FragmentService from 'fragmentarium/application/FragmentService'
import withData from 'http/withData'
import { QueryItem, QueryResult } from 'query/QueryResult'
import isRetryableSearchError from 'http/isRetryableSearchError'
import { RetryFocus, useRetryFocus, useRetrySummary } from 'http/useRetryFocus'
import useClampPageIndex from 'fragmentarium/ui/search/useClampPageIndex'
import getLibraryCountUnit from 'fragmentarium/ui/search/getLibraryCountUnit'
import { matchingLineTotal } from 'query/matchingLineTotals'
import { Col, Row } from 'react-bootstrap'
import { FragmentSearchCriteria } from 'query/FragmentQuery'
import { linesToShow } from 'fragmentarium/ui/search/FragmentariumSearch'
import 'fragmentarium/ui/search/FragmentariumSearchResult.sass'
import { stringify } from 'common/utils/queryString'
import {
  FragmentLines,
  FragmentLinesService,
} from 'fragmentarium/ui/search/FragmentariumSearchResultComponents'
import DossiersService from 'dossiers/application/DossiersService'
import PaginationItems, {
  PaginationPosition,
} from 'fragmentarium/ui/search/PaginationItems'
import {
  createPagedFragmentQuery,
  fragmentPageKey,
  hasNextPageAfter,
  getLastPageIndex,
  isLineQuery,
  paginationURLParam,
  RESULT_PAGE_SIZES,
  SearchPagination,
} from 'fragmentarium/ui/search/pagination'

function ResultPages({
  fragments,
  fragmentService,
  dossiersService,
  linesToShow,
  queryLemmas,
  pageIndex,
  pageSize,
  hasNextPage,
  lastPageIndex,
  showPaginationControls,
  querySignature,
}: {
  fragments: readonly QueryItem[]
  fragmentService: FragmentLinesService
  dossiersService: DossiersService
  linesToShow: number
  queryLemmas?: readonly string[]
  pageIndex: number
  pageSize: number
  hasNextPage: boolean
  lastPageIndex: number | null
  showPaginationControls: boolean
  querySignature: string
}): JSX.Element {
  const renderPageButtons = (
    position: PaginationPosition,
  ): JSX.Element | null =>
    showPaginationControls ? (
      <Row>
        <Col className="d-flex justify-content-center">
          <PaginationItems
            activePage={pageIndex}
            pageSize={pageSize}
            hasNextPage={hasNextPage}
            lastPageIndex={lastPageIndex}
            paginationURLParam={paginationURLParam}
            position={position}
          />
        </Col>
      </Row>
    ) : null

  return (
    <>
      {renderPageButtons('top')}
      {fragments.map((fragment, index) => (
        <React.Fragment
          key={`${querySignature}:${pageIndex}:${pageSize}:${index}:${fragment.museumNumber}:${fragment.matchingLines.join(
            ',',
          )}`}
        >
          <FragmentLines
            fragmentService={fragmentService}
            dossiersService={dossiersService}
            queryItem={fragment}
            active={pageIndex}
            queryLemmas={queryLemmas}
            linesToShow={linesToShow}
          />
        </React.Fragment>
      ))}

      {renderPageButtons('bottom')}
    </>
  )
}

export type SearchResultFragmentService = FragmentLinesService &
  Pick<FragmentService, 'query'>

type SearchResultProps = {
  fragmentService: SearchResultFragmentService
  dossiersService: DossiersService
  fragmentQuery: FragmentSearchCriteria
  pagination: SearchPagination
}

type PageProps = SearchResultProps & { retryFocus: RetryFocus }

const PagedSearchResult = withData<PageProps, unknown, QueryResult>(
  ({
    data,
    fragmentService,
    dossiersService,
    fragmentQuery,
    pagination: { pageIndex, pageSize },
    retryFocus,
  }): JSX.Element => {
    const visibleItems = data.items.slice(0, pageSize).map((item) => ({
      ...item,
      totalMatchingLines: matchingLineTotal(item, fragmentQuery),
    }))
    const lastPageIndex = getLastPageIndex(data.totalDocuments, pageSize)
    const isOutOfRange = useClampPageIndex(
      pageIndex,
      lastPageIndex,
      paginationURLParam,
    )
    const summary = useRetrySummary<HTMLDivElement>(
      retryFocus,
      isOutOfRange && lastPageIndex !== null
        ? fragmentPageKey(fragmentQuery, { pageIndex: lastPageIndex, pageSize })
        : null,
    )

    if (isOutOfRange) {
      return <></>
    }

    const lineQuery = isLineQuery(fragmentQuery)
    const effectiveHasNextPage =
      lastPageIndex === null
        ? hasNextPageAfter(data.items, pageSize, data.hasNextPage)
        : pageIndex < lastPageIndex
    const fragmentCount = visibleItems.length
    const offset = pageIndex * pageSize
    const hasLineCount = typeof data.matchCountTotal === 'number'
    const countUnit = getLibraryCountUnit(fragmentQuery)
    const isCompleteFirstPage = pageIndex === 0 && !effectiveHasNextPage
    const showPaginationControls = !(
      isCompleteFirstPage && visibleItems.length < RESULT_PAGE_SIZES[0]
    )
    const pageDocumentCount = `${fragmentCount.toLocaleString()} document${
      fragmentCount === 1 ? '' : 's'
    }`
    const documentRange =
      fragmentCount > 0
        ? `Showing documents ${(offset + 1).toLocaleString()}-${(
            offset + fragmentCount
          ).toLocaleString()}${
            lastPageIndex === null
              ? ''
              : ` of ${data.totalDocuments?.toLocaleString()}`
          }`
        : pageIndex > 0
          ? 'No results on this page'
          : 'Found 0 documents'
    const lineCountInfo =
      lineQuery && hasLineCount
        ? `Found ${data.isMatchCountTotalExact === false ? 'about ' : ''}${data.matchCountTotal.toLocaleString()} ${countUnit}${
            data.matchCountTotal === 1 ? '' : 's'
          }`
        : null
    const resultInfo = lineCountInfo
      ? `${lineCountInfo}. ${documentRange}`
      : lastPageIndex === null && isCompleteFirstPage
        ? `Found ${pageDocumentCount}`
        : documentRange
    const showNumberSuggestion =
      fragmentCount === 0 && fragmentQuery.number?.match(/^[^.]+\s+[^.]+$/)
    const fixedNumber = fragmentQuery.number?.split(/\s+/).join('.')
    return (
      <>
        <Row>
          <Col
            {...summary}
            className="fragment-result__match-info justify-content-center"
          >
            {resultInfo}
            {showNumberSuggestion && (
              <>
                {'. Did you mean'}
                &nbsp;
                <a
                  href={`/library/search?${stringify({
                    ...fragmentQuery,
                    number: fixedNumber,
                  })}`}
                >
                  {fixedNumber}
                </a>
                ?
              </>
            )}
          </Col>
        </Row>

        {(fragmentCount > 0 || pageIndex > 0 || effectiveHasNextPage) && (
          <ResultPages
            fragments={visibleItems}
            fragmentService={fragmentService}
            dossiersService={dossiersService}
            queryLemmas={fragmentQuery.lemmas?.split('+')}
            pageIndex={pageIndex}
            pageSize={pageSize}
            hasNextPage={effectiveHasNextPage}
            lastPageIndex={lastPageIndex}
            showPaginationControls={showPaginationControls}
            querySignature={stringify(fragmentQuery)}
            linesToShow={Math.max(
              _.trimEnd(fragmentQuery.transliteration || '').split('\n').length,
              linesToShow,
            )}
          />
        )}
      </>
    )
  },
  ({ fragmentService, fragmentQuery, pagination }) =>
    fragmentService.query(createPagedFragmentQuery(fragmentQuery, pagination)),
  {
    retry: isRetryableSearchError,
    retryFocus: ({ retryFocus }) => retryFocus,
  },
)

export function SearchResult(props: SearchResultProps): JSX.Element {
  const focus = useRetryFocus(
    fragmentPageKey(props.fragmentQuery, props.pagination),
  )
  return (
    <PagedSearchResult key={focus.requestKey} retryFocus={focus} {...props} />
  )
}
