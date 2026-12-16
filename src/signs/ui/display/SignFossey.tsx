import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import {
  Link,
  useLocation,
  useNavigate,
  useNavigationType,
} from 'react-router-dom'
import _ from 'lodash'
import { Button } from 'react-bootstrap'
import { museumNumberToString } from 'fragmentarium/domain/MuseumNumber'
import { Fossey } from 'signs/domain/Sign'
import {
  FosseyDynasty,
  fosseyDynasties,
  fosseyKingLabel,
} from 'signs/domain/fosseyKing'

export const fosseyMaxRows = 3

export interface FosseyRange {
  readonly first: number
  readonly last: number
  readonly isCf?: boolean
  readonly suffix?: string
}

export function fosseyLabel(fossey: Fossey): string {
  return `${fossey.isCf ? 'cf. ' : ''}${fossey.number}${fossey.suffix ?? ''}`
}

function mergeIntoRanges(numbers: readonly number[]): FosseyRange[] {
  const ranges: FosseyRange[] = []
  numbers.forEach((number) => {
    const last = ranges[ranges.length - 1]
    if (last && number <= last.last + 1) {
      ranges[ranges.length - 1] = { first: last.first, last: number }
    } else {
      ranges.push({ first: number, last: number })
    }
  })
  return ranges
}

export function groupFossey(fosseys: readonly Fossey[]): {
  withImages: readonly Fossey[]
  ranges: readonly FosseyRange[]
} {
  const sorted = _.sortBy(fosseys, (fossey) => fossey.number)
  const [cf, plain] = _.partition(
    sorted.filter((fossey) => fossey.sign === ''),
    (fossey) => fossey.isCf,
  )
  return {
    withImages: sorted.filter((fossey) => fossey.sign !== ''),
    ranges: [
      ...mergeIntoRanges(plain.map(({ number }) => number)),
      ..._.uniqBy(cf, ({ number, suffix }) => `${number}${suffix ?? ''}`).map(
        ({ number, suffix }): FosseyRange => ({
          first: number,
          last: number,
          isCf: true,
          ...(suffix ? { suffix } : {}),
        }),
      ),
    ],
  }
}

function gridColumnCount(element: HTMLElement): number | null {
  const tracks = window
    .getComputedStyle(element)
    .gridTemplateColumns.split(' ')
    .filter((track) => track !== '' && track !== 'none')
  return tracks.length > 0 ? tracks.length : null
}

function useGridColumns(
  element: HTMLElement | null,
): number | null | undefined {
  const [columns, setColumns] = useState<number | null | undefined>(undefined)
  useLayoutEffect(() => {
    if (element === null) {
      return
    }
    const measure = (): void => setColumns(gridColumnCount(element))
    measure()
    if (typeof ResizeObserver === 'undefined') {
      return
    }
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])
  return columns
}

function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

function FosseyCard({
  fossey,
  dynasty,
}: {
  fossey: Fossey
  dynasty?: string
}): JSX.Element {
  const label = fosseyLabel(fossey)
  const kingLabel = fossey.king ? fosseyKingLabel(fossey.king) : null
  return (
    <figure className="SignPage__fossey-card">
      <div className="SignPage__fossey-image">
        <img src={svgDataUrl(fossey.sign)} alt={`Fossey ${label}`} />
      </div>
      <figcaption className="SignPage__fossey-caption">
        {dynasty && <span className="SignPage__fossey-dynasty">{dynasty}</span>}
        <span className="SignPage__fossey-number">
          <strong>{label}</strong>
          {fossey.page > 0 && (
            <span className="SignPage__fossey-muted">p. {fossey.page}</span>
          )}
        </span>
        {fossey.reference && <span>{fossey.reference}</span>}
        {fossey.museumNumber && (
          <span>
            (={' '}
            <Link to={`/library/${museumNumberToString(fossey.museumNumber)}`}>
              {museumNumberToString(fossey.museumNumber)}
            </Link>
            )
          </span>
        )}
        {kingLabel && (
          <span className="SignPage__fossey-muted">({kingLabel})</span>
        )}
      </figcaption>
    </figure>
  )
}

function FosseyDynastyLinks({
  dynasties,
  onJump,
}: {
  dynasties: readonly FosseyDynasty[]
  onJump: (dynasty: FosseyDynasty) => void
}): JSX.Element {
  return (
    <nav
      className="SignPage__fossey-dynasties"
      aria-label="Fossey forms by dynasty"
    >
      <span>Jump to: </span>
      <ul>
        {dynasties.map((dynasty) => (
          <li key={dynasty.anchor}>
            <a
              href={`#${dynasty.anchor}`}
              onClick={(event): void => {
                event.preventDefault()
                onJump(dynasty)
              }}
            >
              {dynasty.name} ({dynasty.count})
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function FosseyCards({ fosseys }: { fosseys: readonly Fossey[] }): JSX.Element {
  const [container, setContainer] = useState<HTMLUListElement | null>(null)
  const [expanded, setExpanded] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const columns = useGridColumns(container)
  const fitting =
    columns === null || columns === undefined
      ? fosseys.length
      : Math.min(fosseys.length, columns * fosseyMaxRows)
  const hasMore = fitting < fosseys.length
  const dynasties = useMemo(() => fosseyDynasties(fosseys), [fosseys])
  const firsts = new Map(dynasties.map((dynasty) => [dynasty.first, dynasty]))
  const target = dynasties.find(({ anchor }) => location.hash === `#${anchor}`)
  const navigationType = useNavigationType()
  const handledJump = useRef<string | null>(null)
  const handledHash = useRef<string | null>(null)
  const requestedJump = useRef(false)

  // A jump is one navigation to a dynasty anchor (a click on its link, a
  // shared link, or Back/Forward to it): it opens the hidden cards if it needs
  // them, then scrolls to and focuses the first form, once. A later "Show
  // less" or "Show more" does not repeat it. Leaving the anchor forgets the
  // jump, so Back to it jumps again. A replace that only updates the page's
  // state (same hash, not from a link here) is not a jump.
  useEffect(() => {
    if (target === undefined) {
      handledJump.current = null
      handledHash.current = null
      return
    }
    if (columns === undefined || handledJump.current === location.key) {
      return
    }
    if (
      navigationType === 'REPLACE' &&
      handledHash.current === location.hash &&
      !requestedJump.current
    ) {
      handledJump.current = location.key
      return
    }
    if (!expanded && target.first >= fitting) {
      setExpanded(true)
      return
    }
    const element = document.getElementById(target.anchor)
    if (element) {
      handledJump.current = location.key
      handledHash.current = location.hash
      requestedJump.current = false
      element.scrollIntoView?.({ block: 'start' })
      element.focus({ preventScroll: true })
    }
  }, [
    target,
    columns,
    fitting,
    expanded,
    location.key,
    location.hash,
    navigationType,
  ])

  const jump = (dynasty: FosseyDynasty): void => {
    requestedJump.current = true
    void navigate(
      {
        pathname: location.pathname,
        search: location.search,
        hash: dynasty.anchor,
      },
      { replace: true, state: location.state },
    )
  }

  return (
    <>
      {dynasties.length > 1 && (
        <FosseyDynastyLinks dynasties={dynasties} onJump={jump} />
      )}
      <ul className="SignPage__fossey-cards" ref={setContainer}>
        {fosseys
          .slice(0, expanded ? fosseys.length : fitting)
          .map((fossey, index) => (
            <li
              key={`${fossey.page}-${fossey.number}${fossey.suffix ?? ''}${
                fossey.isCf ? '-cf' : ''
              }`}
              id={firsts.get(index)?.anchor}
              tabIndex={firsts.has(index) ? -1 : undefined}
            >
              <FosseyCard fossey={fossey} dynasty={firsts.get(index)?.name} />
            </li>
          ))}
      </ul>
      {hasMore && (
        <div className="SignPage__show-more">
          <Button
            variant="outline-primary"
            size="sm"
            aria-expanded={expanded}
            onClick={(): void => setExpanded(!expanded)}
          >
            {expanded
              ? 'Show less'
              : `Show more (${fosseys.length - fitting} more)`}
          </Button>
        </div>
      )}
    </>
  )
}

export function fosseySummary(total: number, withImages: number): string {
  if (withImages === 0) {
    return `${total} number${total === 1 ? '' : 's'} · no sign images available`
  }
  return withImages === total
    ? `${total} form${total === 1 ? '' : 's'}, all with sign images`
    : `${total} numbers · ${withImages} with sign images; the others are grouped into ranges below`
}

export default function FosseyDisplay({
  fosseys,
}: {
  fosseys: readonly Fossey[]
}): JSX.Element {
  const { withImages, ranges } = groupFossey(fosseys)
  return (
    <>
      <p className="SignPage__note">
        {fosseySummary(fosseys.length, withImages.length)}
      </p>
      {withImages.length > 0 && <FosseyCards fosseys={withImages} />}
      {ranges.length > 0 && (
        <ul className="SignPage__fossey-ranges">
          {ranges.map(({ first, last, isCf, suffix = '' }) => (
            <li
              key={`${isCf ? 'cf-' : ''}${first}${suffix}`}
              className="SignPage__fossey-range"
            >
              <strong>
                {isCf ? 'cf. ' : ''}
                {first === last ? `${first}${suffix}` : `${first} – ${last}`}
              </strong>
              <span>
                {last - first + 1} number{last === first ? '' : 's'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
