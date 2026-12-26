import React from 'react'
import { OverlayTrigger, Tooltip } from 'react-bootstrap'
import { PatternLabel } from 'dictionary/domain/Word'
import {
  findEndingPattern,
  findGagPattern,
  GagPattern,
  isAfformative,
} from 'dictionary/domain/gagPatterns'
import 'dictionary/ui/display/wordEntry.sass'

function PatternDescription({
  label,
  pattern,
}: {
  label: string
  pattern: GagPattern
}): JSX.Element {
  return (
    <div>
      <strong>
        {label}
        {pattern.reference}
      </strong>{' '}
      · {pattern.functions}
    </div>
  )
}

function PatternName({
  derivedPattern,
}: {
  derivedPattern: PatternLabel
}): JSX.Element {
  return isAfformative(derivedPattern.pattern) ? (
    <>{derivedPattern.pattern}</>
  ) : (
    <em>
      {derivedPattern.pattern}
      {derivedPattern.ending ?? ''}
    </em>
  )
}

export default function GagPatternLabel({
  derivedPattern,
  id,
}: {
  derivedPattern: PatternLabel
  id: string
}): JSX.Element {
  const pattern = findGagPattern(derivedPattern.pattern)
  const ending = findEndingPattern(derivedPattern.ending)
  const unchecked = derivedPattern.checked === false
  const uncertain = !unchecked && derivedPattern.uncertain === true
  const tooltip = (
    <Tooltip id={id}>
      {pattern && <PatternDescription label="" pattern={pattern} />}
      {ending && (
        <PatternDescription
          label={`-${derivedPattern.ending}: `}
          pattern={ending}
        />
      )}
      {unchecked && <em>Automatic label, not yet checked.</em>}
      {uncertain && <em>Uncertain label.</em>}
    </Tooltip>
  )
  const className = `word-entry__gag${unchecked ? ' word-entry__gag--unchecked' : ''}`
  const name = (
    <>
      <span className="visually-hidden">Pattern: </span>
      <PatternName derivedPattern={derivedPattern} />
      {(unchecked || uncertain) && '?'}
    </>
  )
  return pattern || ending || unchecked || uncertain ? (
    <OverlayTrigger placement="top" overlay={tooltip}>
      <span className={className} tabIndex={0} aria-describedby={id}>
        {name}
      </span>
    </OverlayTrigger>
  ) : (
    <span className={className}>{name}</span>
  )
}
