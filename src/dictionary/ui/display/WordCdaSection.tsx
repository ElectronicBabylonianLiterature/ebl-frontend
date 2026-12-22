import React from 'react'
import Word from 'dictionary/domain/Word'
import WordService from 'dictionary/application/WordService'
import { Markdown } from 'common/ui/Markdown'
import { WordEntrySubsection } from 'dictionary/ui/display/WordEntrySection'
import { AmplifiedMeaningsDetails } from 'dictionary/ui/display/WordDisplayParts'
import WordDerivedGroups from 'dictionary/ui/display/WordDerivedGroups'
import {
  CdaAddendaCredit,
  CdaCredit,
} from 'dictionary/ui/display/WordSourceCredits'

export default function WordCdaSection({
  word,
  showCda,
  wordService,
}: {
  word: Word
  showCda: boolean
  wordService: WordService
}): JSX.Element {
  const hasStems = word.amplifiedMeanings.some(({ key }) => key.trim() !== '')
  const hasNumberedMeanings = word.amplifiedMeanings.length > 0 && !hasStems
  return (
    <>
      {showCda && (
        <>
          {CdaCredit}
          {(word.meaning || hasNumberedMeanings) && (
            <WordEntrySubsection id="cda-meaning" title="Meaning">
              {word.meaning && <Markdown text={word.meaning} />}
              {hasNumberedMeanings && (
                <AmplifiedMeaningsDetails
                  amplifiedMeanings={word.amplifiedMeanings}
                />
              )}
            </WordEntrySubsection>
          )}
          {hasStems && (
            <WordEntrySubsection id="cda-stems" title="Attested stems">
              <AmplifiedMeaningsDetails
                amplifiedMeanings={word.amplifiedMeanings}
              />
            </WordEntrySubsection>
          )}
          {word.derived.length > 0 && (
            <WordEntrySubsection id="cda-derived" title="Derivatives">
              <WordDerivedGroups
                wordId={word._id}
                derived={word.derived}
                wordService={wordService}
              />
            </WordEntrySubsection>
          )}
        </>
      )}
      {word.cdaAddenda && (
        <WordEntrySubsection
          id="cda-addenda"
          title="Justifications, addenda and corrigenda"
        >
          <Markdown text={word.cdaAddenda} />
          {CdaAddendaCredit}
        </WordEntrySubsection>
      )}
    </>
  )
}
