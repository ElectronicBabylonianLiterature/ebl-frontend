import React, { useRef, useState } from 'react'
import _ from 'lodash'
import ExternalLink from 'common/ui/ExternalLink'
import { SumerianWord } from 'sumerian-dictionary/domain/SumerianWord'
import { Citation } from 'sumerian-dictionary/domain/SumerianWordParts'
import { getEtcslUrl } from 'sumerian-dictionary/domain/sumerianWordHelpers'

function getCitationLabel(citation: Citation): string {
  return [citation.work, citation.passage].filter(Boolean).join(' ')
}

function CitedPassage({
  citation,
  id,
}: {
  citation: Citation
  id: string
}): JSX.Element {
  return (
    <div
      id={id}
      role="group"
      aria-label={getCitationLabel(citation)}
      className="SumerianDictionary__cited-passage"
    >
      {getCitationLabel(citation)}
      {' · '}
      {citation.etcsl ? (
        <ExternalLink href={getEtcslUrl(citation.etcsl)}>
          Open in ETCSL
        </ExternalLink>
      ) : (
        'No ETCSL edition'
      )}{' '}
      <span className="SumerianDictionary__cited-passage-hint">
        (Esc closes)
      </span>
    </div>
  )
}

function CitedWork({ citation }: { citation: Citation }): JSX.Element {
  const [passageId] = useState(() => _.uniqueId('SumerianCitedPassage-'))
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)

  function closeOnEscape(keyboardEvent: React.KeyboardEvent): void {
    if (keyboardEvent.key === 'Escape' && open) {
      setOpen(false)
      buttonRef.current?.focus()
    }
  }

  return (
    <div onKeyDown={closeOnEscape}>
      <button
        ref={buttonRef}
        type="button"
        className="SumerianDictionary__work"
        aria-label={`${citation.work}, show citation`}
        aria-describedby={citation.passage ? `${passageId}-passage` : undefined}
        aria-expanded={open}
        aria-controls={open ? passageId : undefined}
        onClick={(): void => setOpen(!open)}
      >
        <span className="SumerianDictionary__work-title">{citation.work}</span>
        <span aria-hidden="true"> ▾</span>
      </button>
      {citation.passage && (
        <>
          {' '}
          <span id={`${passageId}-passage`}>{citation.passage}</span>
        </>
      )}
      {open && <CitedPassage citation={citation} id={passageId} />}
    </div>
  )
}

export default function SumerianWordCitations({
  word,
}: {
  word: SumerianWord
}): JSX.Element {
  return (
    <ol className="SumerianDictionary__citations">
      {word.citations.map((citation, index) => (
        <li key={index}>
          <CitedWork citation={citation} />
        </li>
      ))}
    </ol>
  )
}
