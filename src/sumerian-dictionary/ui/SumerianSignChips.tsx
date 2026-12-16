import React from 'react'
import classNames from 'classnames'
import { Link } from 'react-router-dom'
import {
  SignCandidate,
  SignPosition,
} from 'sumerian-dictionary/domain/SumerianWordParts'
import {
  getListNumberLabel,
  getListNumberWork,
  getSandhiReading,
  groupGlossRuns,
  hasEblSignPage,
} from 'sumerian-dictionary/domain/sumerianSigns'
import {
  getSignChipTitle,
  glossTitle,
  notASignLabels,
} from 'sumerian-dictionary/ui/sumerianSignTitles'

function ChipGlyph({ candidate }: { candidate: SignCandidate }): JSX.Element {
  const { utf8, listNumber } = candidate
  return utf8 || !listNumber ? (
    <span className="SumerianDictionary__chip-glyph">{utf8 || '?'}</span>
  ) : (
    <span
      className="SumerianDictionary__chip-glyph SumerianDictionary__chip-glyph--number"
      title={`eBL gives this sign no character; its number in ${getListNumberWork(listNumber)}`}
    >
      {getListNumberLabel(listNumber)}
    </span>
  )
}

function ChipReading({
  position,
  prefix = '',
}: {
  position: SignPosition
  prefix?: string
}): JSX.Element {
  const { before, reading, after } = getSandhiReading(position)
  const faint = (letters: string): JSX.Element | null =>
    letters ? (
      <span className="SumerianDictionary__sandhi">{letters}</span>
    ) : null
  const content = (
    <>
      {prefix}
      {faint(before)}
      {reading}
      {faint(after)}
    </>
  )
  return (
    <span className="SumerianDictionary__chip-reading SumerianDictionary__translit">
      {position.determinative ? (
        <>
          {'{'}
          {content}
          {'}'}
        </>
      ) : (
        content
      )}
    </span>
  )
}

function ChipName({
  position,
  name,
}: {
  position: SignPosition
  name: string
}): JSX.Element {
  return (
    <span className="SumerianDictionary__chip-name">
      {position.optional ? `${name} · optional` : name}
    </span>
  )
}

function SignChipBody({
  position,
  candidate,
}: {
  position: SignPosition
  candidate: SignCandidate
}): JSX.Element {
  return (
    <>
      <ChipGlyph candidate={candidate} />
      <ChipReading position={position} />
      <ChipName position={position} name={candidate.name} />
      {candidate.signList === 'ogsl' && (
        <span className="SumerianDictionary__sign-list">OGSL</span>
      )}
      {candidate.knownWrongCharacter && (
        <span className="SumerianDictionary__sign-warning">
          eBL character known wrong
        </span>
      )}
    </>
  )
}

function SignChip({
  position,
  candidate,
}: {
  position: SignPosition
  candidate: SignCandidate
}): JSX.Element {
  const className = classNames('SumerianDictionary__chip', {
    'SumerianDictionary__chip--optional': position.optional,
    'SumerianDictionary__chip--gloss': position.gloss,
  })
  const title = getSignChipTitle(position, candidate)
  const body = <SignChipBody position={position} candidate={candidate} />
  return hasEblSignPage(candidate) ? (
    <Link
      className={className}
      to={`/tools/signs/${encodeURIComponent(candidate.name)}`}
      title={title}
    >
      {body}
    </Link>
  ) : (
    <span className={className} title={title}>
      {body}
    </span>
  )
}

function NotASignChip({ position }: { position: SignPosition }): JSX.Element {
  const kind = position.kind === 'sign' ? 'unresolved' : position.kind
  const { label, title } = notASignLabels[kind]
  const className = classNames(
    'SumerianDictionary__chip SumerianDictionary__chip--not-a-sign',
    { 'SumerianDictionary__chip--optional': position.optional },
  )
  return (
    <span className={className} title={title}>
      <span className="SumerianDictionary__chip-glyph">&nbsp;</span>
      <ChipReading position={position} prefix={kind === 'grammar' ? '-' : ''} />
      <ChipName position={position} name={label} />
    </span>
  )
}

function PositionChips({ position }: { position: SignPosition }): JSX.Element {
  if (position.kind !== 'sign' || position.candidates.length === 0) {
    return <NotASignChip position={position} />
  }
  const chips = position.candidates.map((candidate, index) => (
    <SignChip key={index} position={position} candidate={candidate} />
  ))
  return position.candidates.length > 1 ? (
    <span
      className="SumerianDictionary__chip-alternatives"
      role="group"
      aria-label="Read either way"
      title="Read either way"
    >
      {chips}
    </span>
  ) : (
    <>{chips}</>
  )
}

export default function SumerianSignSequence({
  positions,
}: {
  positions: readonly SignPosition[]
}): JSX.Element {
  return (
    <div className="SumerianDictionary__sign-sequence">
      {groupGlossRuns(positions).map((run, runIndex) => {
        const chips = run.positions.map((position, index) => (
          <PositionChips key={index} position={position} />
        ))
        return run.gloss ? (
          <span
            key={runIndex}
            className="SumerianDictionary__gloss"
            title={glossTitle}
          >
            <span className="SumerianDictionary__gloss-label">gloss</span>
            <span className="SumerianDictionary__gloss-signs">{chips}</span>
          </span>
        ) : (
          <React.Fragment key={runIndex}>{chips}</React.Fragment>
        )
      })}
    </div>
  )
}
