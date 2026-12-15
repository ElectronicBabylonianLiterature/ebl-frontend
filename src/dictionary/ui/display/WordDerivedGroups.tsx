import React from 'react'
import { Derived, DerivedPattern } from 'dictionary/domain/Word'
import {
  derivedWordId,
  findGroupPattern,
  findWordPattern,
} from 'dictionary/domain/gagPatterns'
import GagPatternLabel from 'dictionary/ui/display/GagPatternLabel'
import { SingleDerivative } from 'dictionary/ui/display/WordDisplayParts'
import 'dictionary/ui/display/wordEntry.sass'

function labelId(wordId: string, ...parts: readonly number[]): string {
  return ['gag-pattern', wordId, ...parts].join('-').replace(/\s/g, '-')
}

function DerivedGroupWords({
  wordId,
  group,
  groupIndex,
  derivedPattern,
}: {
  wordId: string
  group: readonly Derived[]
  groupIndex: number
  derivedPattern?: DerivedPattern
}): JSX.Element {
  return (
    <>
      {group.map((entry, index) => {
        const wordPattern =
          index > 0
            ? findWordPattern(derivedPattern, derivedWordId(entry))
            : undefined
        return (
          <React.Fragment key={index}>
            {index > 0 && ', '}
            <SingleDerivative {...entry} />
            {wordPattern && (
              <GagPatternLabel
                derivedPattern={wordPattern}
                id={labelId(wordId, groupIndex, index)}
              />
            )}
          </React.Fragment>
        )
      })}
    </>
  )
}

export default function WordDerivedGroups({
  wordId,
  derived,
  derivedPatterns,
}: {
  wordId: string
  derived: readonly Derived[][]
  derivedPatterns?: readonly DerivedPattern[]
}): JSX.Element {
  return (
    <ol className="word-entry__derived-groups">
      {derived.map((group, index) => {
        const derivedPattern = findGroupPattern(derivedPatterns, index)
        return (
          <li key={index}>
            {derivedPattern && (
              <GagPatternLabel
                derivedPattern={derivedPattern}
                id={labelId(wordId, index)}
              />
            )}
            <DerivedGroupWords
              wordId={wordId}
              group={group}
              groupIndex={index}
              derivedPattern={derivedPattern}
            />
          </li>
        )
      })}
    </ol>
  )
}
