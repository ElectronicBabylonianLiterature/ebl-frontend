import React, { useEffect, useState } from 'react'
import _ from 'lodash'
import ExternalLink from 'common/ui/ExternalLink'
import LadRepository, {
  LadEntry,
} from 'dictionary/infrastructure/LadRepository'
import { LadCredit } from 'dictionary/ui/display/WordSourceCredits'
import 'dictionary/ui/display/wordEntry.sass'

export const defaultLadRepository = new LadRepository()

export function ladEntryUrl(ladId: string): string {
  return `https://lad.saw-leipzig.de/entry/${encodeURIComponent(ladId)}`
}

function useLadEntry(
  ladId: string,
  ladRepository: LadRepository,
): LadEntry | null {
  const [entry, setEntry] = useState<LadEntry | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    ladRepository.find(ladId, controller.signal).then(setEntry).catch(_.noop)
    return () => controller.abort()
  }, [ladId, ladRepository])
  return entry
}

function LadMeanings({ entry }: { entry: LadEntry }): JSX.Element {
  return (
    <>
      {_.toPairs(entry.header?.meaning ?? {}).map(([language, meaning]) => (
        <span key={language} lang={language}>
          {meaning} <small>{language}</small>{' '}
        </span>
      ))}
    </>
  )
}

function LadCard({
  ladId,
  ladRepository,
}: {
  ladId: string
  ladRepository: LadRepository
}): JSX.Element {
  const entry = useLadEntry(ladId, ladRepository)
  return (
    <article className="word-entry__card" id={`lad-${ladId}`}>
      <header className="word-entry__card-head">
        <span className="word-entry__card-id">{ladId}</span>
        {entry && (
          <>
            <span className="word-entry__card-lemma">{entry.lemma}</span>
            {entry.header?.pos && (
              <span className="word-entry__tag">{entry.header.pos.term}</span>
            )}
            {entry.status && (
              <span className="word-entry__tag" title="LAD editorial status">
                {entry.status}
              </span>
            )}
            {entry.edition && (
              <span
                className="word-entry__tag"
                title="LAD edition of the entry"
              >
                ed. {entry.edition}
              </span>
            )}
          </>
        )}
        <ExternalLink
          className="word-entry__card-link"
          href={entry?.url ?? ladEntryUrl(ladId)}
        >
          Open in LAD
        </ExternalLink>
      </header>
      {entry && (
        <dl className="word-entry__facts">
          <dt>Meaning</dt>
          <dd>
            <LadMeanings entry={entry} />
          </dd>
        </dl>
      )}
    </article>
  )
}

export default function LadEntries({
  ladIds,
  ladRepository = defaultLadRepository,
}: {
  ladIds: readonly string[]
  ladRepository?: LadRepository
}): JSX.Element {
  return (
    <>
      {ladIds.map((ladId) => (
        <LadCard key={ladId} ladId={ladId} ladRepository={ladRepository} />
      ))}
      {LadCredit}
    </>
  )
}
