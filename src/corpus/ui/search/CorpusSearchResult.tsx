import React from 'react'
import withData, { DataLoadingContext } from 'http/withData'
import TextService from 'corpus/application/TextService'
import { CorpusQuery } from 'query/CorpusQuery'
import { CorpusQueryItem, CorpusQueryResult } from 'query/QueryResult'
import { Col, Row } from 'react-bootstrap'
import _ from 'lodash'
import { CORPUS_MATCH_BATCH_SIZE } from 'corpus/ui/search/CorpusChapterMatches'
import LazyChapterResult from 'corpus/ui/search/CorpusChapterResult'
import {
  CorpusSearchRecovery,
  chapterKey,
  ChapterRevisions,
} from 'corpus/ui/search/CorpusSearchRecovery'
import PaginationItems, {
  PaginationPosition,
} from 'fragmentarium/ui/search/PaginationItems'
import {
  corpusPageSizeURLParam,
  corpusPaginationURLParam,
  createPageRequest,
  parseSearchPagination,
  SearchPagination,
} from 'fragmentarium/ui/search/pagination'
import useClampPageIndex from 'fragmentarium/ui/search/useClampPageIndex'
import { useLocation, useNavigationType } from 'react-router-dom'
import { stringify } from 'common/utils/queryString'
import { getCorpusSearchPresentation } from 'corpus/ui/search/CorpusSearchPresentation'
import 'corpus/ui/search/CorpusSearchResult.sass'
import 'fragmentarium/ui/search/FragmentariumSearchResult.sass'

function ResultPages({
  textService,
  chapters,
  variantsToShow,
  pageIndex,
  pageSize,
  lastPageIndex,
  hasNextPage,
  revisions,
  showPaginationControls,
}: {
  textService: TextService
  chapters: readonly CorpusQueryItem[]
  variantsToShow: number
  pageIndex: number
  pageSize: number
  lastPageIndex: number | null
  hasNextPage: boolean
  revisions: ChapterRevisions
  showPaginationControls: boolean
}): JSX.Element {
  const pageButtons = (position: PaginationPosition) =>
    showPaginationControls ? (
      <Row>
        <Col className="d-flex justify-content-center">
          <PaginationItems
            activePage={pageIndex}
            pageSize={pageSize}
            hasNextPage={hasNextPage}
            lastPageIndex={lastPageIndex}
            paginationURLParam={corpusPaginationURLParam}
            pageSizeURLParam={corpusPageSizeURLParam}
            hash="#corpus"
            position={position}
          />
        </Col>
      </Row>
    ) : null

  return (
    <>
      {pageButtons('top')}
      {chapters.map((chapter) => {
        const key = chapterKey(chapter)
        const { lines, variants } = chapter
        return (
          <LazyChapterResult
            key={JSON.stringify([key, revisions.get(key), lines, variants])}
            chapter={chapter}
            textService={textService}
            variantsToShow={variantsToShow}
            pageIndex={pageIndex}
          />
        )
      })}
      {pageButtons('bottom')}
    </>
  )
}

type CorpusSearchResultProps = {
  active?: boolean
  textService: TextService
  corpusQuery: CorpusQuery
  pagination: SearchPagination
  pageChanged: React.MutableRefObject<boolean>
}

function usePageChanged(
  pageKey: string,
  querySignature: string,
): React.MutableRefObject<boolean> {
  const navigationType = useNavigationType()
  const previous = React.useRef({ pageKey, querySignature })
  const pageChanged = React.useRef(false)
  React.useEffect(() => {
    const { pageKey: lastPageKey, querySignature: lastQuery } = previous.current
    previous.current = { pageKey, querySignature }
    if (lastQuery !== querySignature) {
      pageChanged.current = false
    } else if (lastPageKey !== pageKey && navigationType !== 'REPLACE') {
      pageChanged.current = true
    }
  }, [navigationType, pageKey, querySignature])
  return pageChanged
}

export function createPagedCorpusQuery(
  corpusQuery: CorpusQuery,
  pagination: SearchPagination,
): CorpusQuery {
  return { ...corpusQuery, ...createPageRequest(pagination) }
}

const PagedCorpusSearchResult = withData<
  CorpusSearchResultProps,
  { revisions: ChapterRevisions },
  { result: CorpusQueryResult; revisions: ChapterRevisions }
>(
  ({
    data,
    textService,
    corpusQuery,
    pagination,
    pageChanged,
  }): JSX.Element => {
    const summaryRef = React.useRef<HTMLDivElement>(null)
    const { pageIndex, pageSize } = pagination
    const {
      visibleChapters,
      lastPageIndex,
      hasNextPage,
      summary,
      showPaginationControls,
    } = getCorpusSearchPresentation(data.result, pagination)
    const isOutOfRange = useClampPageIndex(
      pageIndex,
      lastPageIndex,
      corpusPaginationURLParam,
    )
    React.useEffect(() => {
      if (pageChanged.current && !isOutOfRange) {
        pageChanged.current = false
        summaryRef.current?.focus()
      }
    }, [data, isOutOfRange, pageChanged])

    if (isOutOfRange) {
      return <></>
    }

    return (
      <>
        <Row>
          <Col
            ref={summaryRef}
            className="justify-content-center fragment-result__match-info"
            tabIndex={-1}
          >
            {summary}
          </Col>
        </Row>

        {(visibleChapters.length > 0 || pageIndex > 0 || hasNextPage) && (
          <ResultPages
            chapters={visibleChapters}
            textService={textService}
            variantsToShow={Math.min(
              Math.max(
                _.trimEnd(corpusQuery.transliteration || '').split('\n').length,
                3,
              ),
              CORPUS_MATCH_BATCH_SIZE,
            )}
            pageIndex={pageIndex}
            pageSize={pageSize}
            lastPageIndex={lastPageIndex}
            hasNextPage={hasNextPage}
            revisions={data.revisions}
            showPaginationControls={showPaginationControls}
          />
        )}
      </>
    )
  },
  async ({ textService, corpusQuery, pagination, revisions }, signal) => ({
    result: await textService.query(
      createPagedCorpusQuery(corpusQuery, pagination),
      signal,
    ),
    revisions,
  }),
  {
    loadingMessage: 'Loading Corpus results...',
    watch: ({ revisions }) => [revisions],
    retainDataOnRefresh: true,
    retry: true,
  },
)

export function CorpusSearchResult({
  active,
  textService,
  corpusQuery,
}: Omit<CorpusSearchResultProps, 'pagination' | 'pageChanged'>): JSX.Element {
  const location = useLocation()
  const pagination = parseSearchPagination(
    location.search,
    corpusPaginationURLParam,
    corpusPageSizeURLParam,
  )
  const requestKey = stringify(createPagedCorpusQuery(corpusQuery, pagination))
  const pageChanged = usePageChanged(
    `${pagination.pageIndex}:${pagination.pageSize}`,
    stringify(corpusQuery),
  )
  return (
    <DataLoadingContext.Provider value={active !== false}>
      <CorpusSearchRecovery
        key={requestKey}
        textService={textService}
        focusSummaryOnLoad={pageChanged}
      >
        {(revisions) => (
          <PagedCorpusSearchResult
            revisions={revisions}
            textService={textService}
            corpusQuery={corpusQuery}
            pagination={pagination}
            pageChanged={pageChanged}
          />
        )}
      </CorpusSearchRecovery>
    </DataLoadingContext.Provider>
  )
}
