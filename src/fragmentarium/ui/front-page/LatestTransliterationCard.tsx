import FragmentCardThumbnail, {
  hasFragmentCardThumbnail,
} from 'fragmentarium/ui/search/FragmentCardThumbnail'
import React from 'react'
import fragmentPreviewLookup from 'query/fragmentPreviewLookup'
import { Link } from 'react-router-dom'
import { DateTime } from 'luxon'
import withData from 'http/withData'
import FragmentService from 'fragmentarium/application/FragmentService'
import { QueryItem } from 'query/QueryResult'
import { Fragment } from 'fragmentarium/domain/fragment'
import { createFragmentUrl } from 'fragmentarium/ui/FragmentLink'
import ErrorBoundary from 'common/errors/ErrorBoundary'
import useNearViewport from 'common/hooks/useNearViewport'
import {
  getLatestTransliterationRecord,
  hasRenderReadyFragment,
  hasUnsupportedFragmentCardSummary,
} from 'query/queryItemRenderReady'
import UnavailableFragmentCard from 'fragmentarium/ui/search/UnavailableFragmentCard'

const LATEST_CARD_LINES_TO_SHOW = 3

function CompactFragmentCardContent({
  fragment,
  fragmentService,
  queryItem,
}: {
  fragment: Fragment
  fragmentService: FragmentService
  queryItem: QueryItem
}): JSX.Element {
  const { containerRef: thumbnailContainerRef, isNearViewport } =
    useNearViewport()
  const periodAbbr = fragment.script.period.abbreviation
  const latestRecord = getLatestTransliterationRecord(fragment)
  const recordDate = latestRecord
    ? DateTime.fromISO(latestRecord.date).toFormat('d LLL yyyy')
    : null
  const descriptionFirstLine = fragment.description.split('\n')[0] || null
  return (
    <Link
      to={createFragmentUrl(fragment.number)}
      className="latest-addition-card"
    >
      <div ref={thumbnailContainerRef}>
        {hasFragmentCardThumbnail(fragment) && isNearViewport && (
          <ErrorBoundary>
            <div className="latest-addition-card__thumbnail">
              <FragmentCardThumbnail
                fragment={fragment}
                fragmentService={fragmentService}
                queryItem={queryItem}
                linked={false}
              />
            </div>
          </ErrorBoundary>
        )}
      </div>
      <div className="latest-addition-card__body">
        <div className="latest-addition-card__header">
          <div className="latest-addition-card__number">
            {fragment.number}
            {periodAbbr && (
              <span className="latest-addition-card__period">
                {' '}
                ({periodAbbr})
              </span>
            )}
          </div>
          {recordDate && (
            <div className="latest-addition-card__date">{recordDate}</div>
          )}
        </div>
        {descriptionFirstLine && (
          <div className="latest-addition-card__description">
            {descriptionFirstLine}
          </div>
        )}
        {fragment.projects.length > 0 && (
          <div className="latest-addition-card__projects">
            {fragment.projects.map((project) =>
              project.logo ? (
                <img
                  key={project.name}
                  className="latest-addition-card__project-logo"
                  src={project.logo}
                  alt={project.name}
                  title={project.name}
                  loading="lazy"
                  decoding="async"
                />
              ) : null,
            )}
          </div>
        )}
      </div>
      <span className="latest-addition-card__arrow" aria-hidden="true">
        →
      </span>
    </Link>
  )
}

const HydratedCompactFragmentCard = withData<
  { queryItem: QueryItem; fragmentService: FragmentService },
  unknown,
  Fragment
>(
  ({ data: fragment, fragmentService, queryItem }): JSX.Element => (
    <CompactFragmentCardContent
      fragment={fragment}
      fragmentService={fragmentService}
      queryItem={queryItem}
    />
  ),
  ({ fragmentService, queryItem }) => {
    const { lines, excludeLines } = fragmentPreviewLookup(
      queryItem.matchingLines,
      LATEST_CARD_LINES_TO_SHOW,
    )
    return fragmentService.find(queryItem.museumNumber, lines, excludeLines)
  },
)

export function CompactFragmentCard({
  queryItem,
  fragmentService,
}: {
  queryItem: QueryItem
  fragmentService: FragmentService
}): JSX.Element {
  if (hasRenderReadyFragment(queryItem, { includeLatestRecord: true })) {
    return (
      <CompactFragmentCardContent
        fragment={queryItem.fragment}
        fragmentService={fragmentService}
        queryItem={queryItem}
      />
    )
  }

  if (hasUnsupportedFragmentCardSummary(queryItem)) {
    return <UnavailableFragmentCard museumNumber={queryItem.museumNumber} />
  }

  return (
    <HydratedCompactFragmentCard
      queryItem={queryItem}
      fragmentService={fragmentService}
    />
  )
}
