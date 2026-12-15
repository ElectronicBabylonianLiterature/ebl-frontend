import React, { useEffect, useState } from 'react'
import _ from 'lodash'
import Word, { Derived, PatternLabel } from 'dictionary/domain/Word'
import WordService from 'dictionary/application/WordService'
import {
  derivedWordId,
  findDerivedWordPattern,
} from 'dictionary/domain/gagPatterns'
import GagPatternLabel from 'dictionary/ui/display/GagPatternLabel'
import WordMetadataItem from 'dictionary/ui/display/WordMetadataItem'

function useDerivedFromWord(
  derivedFrom: Derived,
  wordService: WordService,
): Word | null {
  const [parent, setParent] = useState<Word | null>(null)
  const parentId = derivedWordId(derivedFrom)
  useEffect(() => {
    const controller = new AbortController()
    wordService.find(parentId, controller.signal).then(setParent).catch(_.noop)
    return () => controller.abort()
  }, [parentId, wordService])
  return parent
}

export function nominalPattern(
  wordId: string,
  parent: Word | null,
): PatternLabel | undefined {
  return parent
    ? findDerivedWordPattern(parent.derived, parent.derivedPatterns, wordId)
    : undefined
}

export default function WordNominalPattern({
  word,
  derivedFrom,
  wordService,
}: {
  word: Word
  derivedFrom: Derived
  wordService: WordService
}): JSX.Element {
  const parent = useDerivedFromWord(derivedFrom, wordService)
  const pattern = nominalPattern(word._id, parent)
  return pattern ? (
    <WordMetadataItem label="Nominal pattern">
      <GagPatternLabel
        derivedPattern={pattern}
        id={`nominal-pattern-${word._id}`.replace(/\s/g, '-')}
      />
    </WordMetadataItem>
  ) : (
    <></>
  )
}
