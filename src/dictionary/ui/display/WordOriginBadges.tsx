import React from 'react'
import { findWordSource, sortSourceCodes } from 'dictionary/domain/wordSources'
import 'dictionary/ui/display/wordEntry.sass'

export function SourceBadge({ code }: { code: string }): JSX.Element {
  const source = findWordSource(code)
  return (
    <span
      className={`word-entry__badge word-entry__badge--${code.toLowerCase()}`}
    >
      <abbr title={source.title}>{source.abbreviation}</abbr>
    </span>
  )
}

export default function WordOriginBadges({
  origins,
}: {
  origins: readonly string[]
}): JSX.Element {
  if (origins.length === 0) {
    return <></>
  }
  return (
    <div
      className="word-entry__badges"
      role="group"
      aria-label="Sources of this entry"
    >
      {sortSourceCodes(origins).map((code) => (
        <SourceBadge key={code} code={code} />
      ))}
    </div>
  )
}
