import React from 'react'
import { Derived, DerivedPattern } from 'dictionary/domain/Word'
import { findGroupPattern } from 'dictionary/domain/gagPatterns'
import GagPatternLabel from 'dictionary/ui/display/GagPatternLabel'
import { Join, SingleDerivative } from 'dictionary/ui/display/WordDisplayParts'
import 'dictionary/ui/display/wordEntry.sass'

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
                id={`gag-pattern-${wordId}-${index}`.replace(/\s/g, '-')}
              />
            )}
            <Join list={group} separator={', '} Component={SingleDerivative} />
          </li>
        )
      })}
    </ol>
  )
}
