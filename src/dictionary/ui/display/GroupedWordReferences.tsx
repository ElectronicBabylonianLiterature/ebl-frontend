import React, { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import _ from 'lodash'
import { ReferenceDto } from 'bibliography/domain/referenceDto'
import createReference from 'bibliography/application/createReference'
import Citation from 'bibliography/domain/Citation'
import InlineMarkdown from 'common/ui/InlineMarkdown'
import WordReferenceList, {
  groupWordReferences,
} from 'dictionary/ui/display/WordReferenceList'
import foldForSearch from 'map/domain/foldForSearch'
import useScrollToHash from 'common/hooks/useScrollToHash'

const ungroupedLabel = 'Not yet grouped'
const initialEntries = 15
const groupIdPrefix = 'reference-group-'

export interface ReferenceGroup {
  readonly label: string
  readonly id: string
  readonly references: readonly ReferenceDto[]
}

export function createReferenceGroups(
  references: readonly ReferenceDto[],
): ReferenceGroup[] {
  const [grouped, ungrouped] = _.partition(references, 'group')
  return _(grouped)
    .groupBy('group')
    .map((members, label) => ({ label, references: members }))
    .concat(
      ungrouped.length > 0
        ? [{ label: ungroupedLabel, references: ungrouped }]
        : [],
    )
    .map((group, index) => ({ ...group, id: `${groupIdPrefix}${index + 1}` }))
    .value()
}

function searchText(dto: ReferenceDto): string {
  const citation = Citation.for(createReference(dto)).getMarkdown()
  return foldForSearch(`${citation} ${dto.notes}`.replace(/[*_^~]/g, ''))
}

export function filterReferenceGroups(
  groups: readonly ReferenceGroup[],
  query: string,
): readonly ReferenceGroup[] {
  const words = foldForSearch(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) {
    return groups
  }
  return groups
    .map((group) => ({
      ...group,
      references: group.references.filter((reference) => {
        const text = searchText(reference)
        return words.every((word) => text.includes(word))
      }),
    }))
    .filter((group) => group.references.length > 0)
}

function countReferences(groups: readonly ReferenceGroup[]): number {
  return _.sumBy(groups, ({ references }) => references.length)
}

function countEntries({ references }: ReferenceGroup): number {
  return groupWordReferences(references).length
}

function GroupIndex({
  groups,
  onSelect,
}: {
  groups: readonly ReferenceGroup[]
  onSelect: () => void
}): JSX.Element {
  return (
    <nav
      className="word-entry__reference-index"
      aria-label="References by group"
    >
      <span>Jump to: </span>
      <ul>
        {groups.map(({ id, label, references }) => (
          <li key={id}>
            <a href={`#${id}`} onClick={() => flushSync(onSelect)}>
              <InlineMarkdown source={label} /> ({references.length})
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function Groups({
  groups,
  limit,
}: {
  groups: readonly ReferenceGroup[]
  limit: number
}): JSX.Element {
  const starts = groups.map((_group, index) =>
    _.sumBy(groups.slice(0, index), countEntries),
  )
  return (
    <>
      {groups.map(
        ({ id, label, references }, index) =>
          starts[index] < limit && (
            <section
              className="word-entry__reference-group"
              id={id}
              key={id}
              aria-labelledby={`${id}-title`}
            >
              <h4 id={`${id}-title`}>
                <InlineMarkdown source={label} />{' '}
                <span className="word-entry__reference-count">
                  {references.length}
                </span>
              </h4>
              <WordReferenceList
                references={references}
                limit={limit - starts[index]}
              />
            </section>
          ),
      )}
    </>
  )
}

export default function GroupedWordReferences({
  references,
}: {
  references: readonly ReferenceDto[]
}): JSX.Element {
  const groups = createReferenceGroups(references)
  const top = useRef<HTMLDivElement>(null)
  const [query, setQuery] = useState('')
  const [linkedGroup] = useState(() =>
    window.location.hash.startsWith(`#${groupIdPrefix}`)
      ? window.location.hash
      : '',
  )
  const [isExpanded, setIsExpanded] = useState(linkedGroup !== '')
  useScrollToHash(linkedGroup)
  const isFiltered = query.trim() !== ''
  const visible = filterReferenceGroups(groups, query)
  const hasMore = _.sumBy(groups, countEntries) > initialEntries

  const showAll = () => {
    setQuery('')
    setIsExpanded(true)
  }
  const showFewer = () => {
    setIsExpanded(false)
    top.current?.scrollIntoView({ block: 'start' })
  }

  return (
    <div ref={top}>
      <GroupIndex groups={groups} onSelect={showAll} />
      <div className="word-entry__reference-filter">
        <input
          type="search"
          className="form-control form-control-sm"
          placeholder="Filter by author, year or word"
          aria-label="Filter the references"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <span role="status">
          {isFiltered && `${countReferences(visible)} of `}
          {references.length} references
        </span>
      </div>
      <Groups
        groups={visible}
        limit={isFiltered || isExpanded ? Infinity : initialEntries}
      />
      {hasMore && !isFiltered && (
        <button
          type="button"
          className="btn btn-outline-secondary btn-sm"
          aria-expanded={isExpanded}
          onClick={isExpanded ? showFewer : showAll}
        >
          {isExpanded
            ? 'Show fewer references'
            : `Show all ${references.length} references`}
        </button>
      )}
    </div>
  )
}
