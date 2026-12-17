import React from 'react'
import classNames from 'classnames'
import { Link } from 'react-router-dom'
import {
  SignCandidate,
  SignPosition,
  SignPositionKind,
} from 'sumerian-dictionary/domain/SumerianWordParts'
import {
  getListNumberLabel,
  getSandhiReading,
  hasEblSignPage,
} from 'sumerian-dictionary/domain/sumerianSigns'
import {
  getNumberGlyphTitle,
  getSignChipExplanation,
  getSignChipTitle,
  notASignLabels,
} from 'sumerian-dictionary/ui/sumerianSignTitles'
import {
  ExplanationButton,
  ExplanationDisclosure,
} from 'sumerian-dictionary/ui/SumerianExplanation'

function getNotASignKind(
  position: SignPosition,
): Exclude<SignPositionKind, 'sign'> {
  return position.kind === 'sign' ? 'unresolved' : position.kind
}

function ChipGlyph({ candidate }: { candidate: SignCandidate }): JSX.Element {
  const { utf8, listNumber } = candidate
  return utf8 || !listNumber ? (
    <span className="SumerianDictionary__chip-glyph">{utf8 || '?'}</span>
  ) : (
    <span
      className="SumerianDictionary__chip-glyph SumerianDictionary__chip-glyph--number"
      title={getNumberGlyphTitle(listNumber)}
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

function SignChipBox({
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

function NotASignChipBox({
  position,
}: {
  position: SignPosition
}): JSX.Element {
  const kind = getNotASignKind(position)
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

function ChipWithExplanation({
  chip,
  explanation,
  disclosure,
}: {
  chip: JSX.Element
  explanation: { id: string; label: string; text: string | null }
  disclosure: ExplanationDisclosure
}): JSX.Element {
  const { id, label, text } = explanation
  return text ? (
    <span className="SumerianDictionary__chip-with-info">
      {chip}
      <ExplanationButton
        explanation={{ id, label, text }}
        disclosure={disclosure}
      />
    </span>
  ) : (
    chip
  )
}

export function SignChip({
  position,
  candidate,
  id,
  disclosure,
}: {
  position: SignPosition
  candidate: SignCandidate
  id: string
  disclosure: ExplanationDisclosure
}): JSX.Element {
  return (
    <ChipWithExplanation
      chip={<SignChipBox position={position} candidate={candidate} />}
      explanation={{
        id,
        label: candidate.name,
        text: getSignChipExplanation(position, candidate),
      }}
      disclosure={disclosure}
    />
  )
}

export function NotASignChip({
  position,
  id,
  disclosure,
}: {
  position: SignPosition
  id: string
  disclosure: ExplanationDisclosure
}): JSX.Element {
  const { label, title } = notASignLabels[getNotASignKind(position)]
  return (
    <ChipWithExplanation
      chip={<NotASignChipBox position={position} />}
      explanation={{ id, label: `${position.reading} (${label})`, text: title }}
      disclosure={disclosure}
    />
  )
}
