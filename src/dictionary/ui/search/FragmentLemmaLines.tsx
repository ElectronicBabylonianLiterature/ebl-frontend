import React from 'react'
import withData from 'http/withData'
import isRetryableSearchError from 'http/isRetryableSearchError'
import { RetryFocus, useRetryFocus, useRetrySummary } from 'http/useRetryFocus'
import { QueryItem, QueryResult } from 'query/QueryResult'
import { Fragment } from 'fragmentarium/domain/fragment'
import FragmentService from 'fragmentarium/application/FragmentService'
import FragmentLink from 'fragmentarium/ui/FragmentLink'
import 'dictionary/ui/search/FragmentLemmaLines.sass'
import _ from 'lodash'
import { Col, Row } from 'react-bootstrap'
import LemmaQueryLink from 'dictionary/ui/display/LemmaQueryLink'
import RenderFragmentLines from 'dictionary/ui/search/RenderFragmentLines'
import {
  hasRenderReadyFragment,
  hasUnsupportedFragmentCardSummary,
} from 'query/queryItemRenderReady'
import { UnavailableSummaryNote } from 'fragmentarium/ui/search/UnavailableFragmentCard'
import fragmentPreviewLookup from 'query/fragmentPreviewLookup'
import {
  countUniqueMatchingLines,
  matchingLineTotal,
} from 'query/matchingLineTotals'

export const FRAGMENT_LINES_TO_SHOW = 3
export const FRAGMENT_EXAMPLE_LIMIT = 10

const FragmentLines = withData<
  {
    lemmaId: string
    lineIndexes: readonly number[]
    totalMatchingLines?: number | null
  },
  {
    museumNumber: string
    fragmentService: FragmentService
  },
  Fragment
>(
  ({
    data: fragment,
    lemmaId,
    lineIndexes,
    totalMatchingLines,
  }): JSX.Element => (
    <RenderFragmentLines
      fragment={fragment}
      linesToShow={FRAGMENT_LINES_TO_SHOW}
      totalMatchingLines={
        totalMatchingLines ?? countUniqueMatchingLines(lineIndexes)
      }
      matchingLineIndexes={lineIndexes}
      lemmaIds={[lemmaId]}
    />
  ),
  (props) =>
    props.fragmentService.find(
      props.museumNumber,
      fragmentPreviewLookup(props.lineIndexes, FRAGMENT_LINES_TO_SHOW).lines,
    ),
  {
    watch: ({ museumNumber, lineIndexes }) => [
      museumNumber,
      lineIndexes.join(','),
    ],
  },
)

function QueryItemFragmentLines({
  queryItem,
  fragmentService,
  lemmaId,
}: {
  queryItem: QueryItem
  fragmentService: FragmentService
  lemmaId: string
}): JSX.Element {
  if (hasRenderReadyFragment(queryItem)) {
    return (
      <RenderFragmentLines
        fragment={queryItem.fragment}
        linesToShow={FRAGMENT_LINES_TO_SHOW}
        totalMatchingLines={matchingLineTotal(queryItem, { lemmas: lemmaId })}
        matchingLineIndexes={queryItem.matchingLines}
        lemmaIds={[lemmaId]}
      />
    )
  }

  if (hasUnsupportedFragmentCardSummary(queryItem)) {
    return <UnavailableSummaryNote />
  }

  return (
    <FragmentLines
      lineIndexes={queryItem.matchingLines}
      totalMatchingLines={queryItem.totalMatchingLines}
      museumNumber={queryItem.museumNumber}
      fragmentService={fragmentService}
      lemmaId={lemmaId}
    />
  )
}

function FragmentLemmaLines({
  queryResult,
  fragmentService,
  lemmaId,
}: {
  queryResult: QueryResult
  fragmentService: FragmentService
  lemmaId: string
}): JSX.Element {
  return (
    <>
      {_.take(queryResult.items, FRAGMENT_EXAMPLE_LIMIT).map(
        (queryItem, index) => {
          return (
            <Row key={index}>
              <Col
                xs={12}
                lg="auto"
                className="fragment-lines-with-lemma__identifier"
              >
                <FragmentLink number={queryItem.museumNumber}>
                  {queryItem.museumNumber}
                </FragmentLink>
              </Col>
              <Col xs={12} lg className={'fragmentlines-column'}>
                <QueryItemFragmentLines
                  queryItem={queryItem}
                  fragmentService={fragmentService}
                  lemmaId={lemmaId}
                />
              </Col>
            </Row>
          )
        },
      )}
    </>
  )
}

type ExamplesProps = {
  lemmaId: string
  fragmentService: FragmentService
}

const LibraryExamples = withData<
  ExamplesProps & { retryFocus: RetryFocus },
  unknown,
  QueryResult
>(
  ({
    data: queryResult,
    fragmentService,
    lemmaId,
    retryFocus,
  }): JSX.Element => {
    const summary = useRetrySummary<HTMLParagraphElement>(retryFocus)
    const hasMatchCount = typeof queryResult.matchCountTotal === 'number'
    const total = hasMatchCount
      ? queryResult.matchCountTotal.toLocaleString()
      : null
    const hasMatches = hasMatchCount
      ? queryResult.matchCountTotal > 0
      : queryResult.items.length > 0

    return (
      <>
        <p {...summary}>
          {hasMatchCount ? (
            <>
              {queryResult.isMatchCountTotalExact === false && 'About '}
              {total} matches&nbsp;
            </>
          ) : (
            <>
              Showing{' '}
              {Math.min(
                queryResult.items.length,
                FRAGMENT_EXAMPLE_LIMIT,
              ).toLocaleString()}{' '}
              Library document example
              {Math.min(queryResult.items.length, FRAGMENT_EXAMPLE_LIMIT) === 1
                ? ''
                : 's'}
              &nbsp;
            </>
          )}
          {hasMatches && <LemmaQueryLink lemmaId={lemmaId} />}
        </p>
        <FragmentLemmaLines
          queryResult={queryResult}
          fragmentService={fragmentService}
          lemmaId={lemmaId}
        />
        {hasMatches && (
          <LemmaQueryLink lemmaId={lemmaId}>
            {hasMatchCount && queryResult.isMatchCountTotalExact !== false ? (
              <>Show all {total} matches in Library search&nbsp;</>
            ) : (
              <>Show matches in Library search&nbsp;</>
            )}
          </LemmaQueryLink>
        )}
      </>
    )
  },
  ({ fragmentService, lemmaId }) =>
    fragmentService.query({
      lemmas: lemmaId,
      limit: FRAGMENT_EXAMPLE_LIMIT,
      count: 'exact',
    }),
  {
    retry: isRetryableSearchError,
    retryFocus: ({ retryFocus }) => retryFocus,
  },
)

export default function FragmentLemmaExamples(
  props: ExamplesProps,
): JSX.Element {
  const retryFocus = useRetryFocus(props.lemmaId)
  return (
    <LibraryExamples key={props.lemmaId} {...props} retryFocus={retryFocus} />
  )
}
