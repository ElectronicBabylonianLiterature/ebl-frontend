import React from 'react'
import Word from 'dictionary/domain/Word'
import WordService from 'dictionary/application/WordService'
import { findWordSource, hasOrigin } from 'dictionary/domain/wordSources'
import { Markdown } from 'common/ui/Markdown'
import { AfoRegisterRedirectBox } from 'afo-register/ui/AfoRegisterSearch'
import { WordEntrySectionProps } from 'dictionary/ui/display/WordEntrySection'
import WordCdaSection from 'dictionary/ui/display/WordCdaSection'
import WordReferences from 'dictionary/ui/display/WordReferences'
import LadEntries from 'dictionary/ui/display/LadEntries'
import DalCards from 'dictionary/ui/display/DalCards'
import { AGI } from 'dictionary/ui/display/WordDisplayAGI'
import {
  AfoRegisterCredit,
  SadCredit,
} from 'dictionary/ui/display/WordSourceCredits'

export interface WordEntrySectionContent extends WordEntrySectionProps {
  readonly content: JSX.Element
}

function SadSection({
  label,
  text,
}: {
  label?: string
  text: string
}): JSX.Element {
  return (
    <>
      {label && <div className="word-entry__label">{label}</div>}
      <div className="supplementsAkkadianDictionaries">
        <Markdown text={text} />
      </div>
      {SadCredit}
    </>
  )
}

function cdaSection(
  word: Word,
  wordService: WordService,
): WordEntrySectionContent[] {
  const showCda = hasOrigin(word, 'CDA')
  return showCda || word.cdaAddenda
    ? [
        {
          id: 'cda',
          title: findWordSource('CDA').title,
          content: (
            <WordCdaSection
              word={word}
              showCda={showCda}
              wordService={wordService}
            />
          ),
        },
      ]
    : []
}

function sourceSections(word: Word): WordEntrySectionContent[] {
  const references = word.references ?? []
  const ladIds = word.lad ?? []
  const dalRecords = word.dal ?? []
  const afoRecords = word.akkadischeGlossareUndIndices ?? []
  return [
    references.length > 0 && {
      id: 'references',
      title: 'References',
      content: <WordReferences references={references} />,
    },
    ladIds.length > 0 && {
      id: 'lad',
      title: findWordSource('LAD').title,
      content: <LadEntries ladIds={ladIds} />,
    },
    word.supplementsAkkadianDictionaries && {
      id: 'sad',
      title: findWordSource('SAD').title,
      content: (
        <SadSection
          label={word.sadLabel}
          text={word.supplementsAkkadianDictionaries}
        />
      ),
    },
    dalRecords.length > 0 && {
      id: 'dal',
      title: findWordSource('DAL').title,
      content: <DalCards records={dalRecords} />,
    },
    afoRecords.length > 0 && {
      id: 'afo-register',
      title: findWordSource('AFO_REGISTER').title,
      content: (
        <>
          <AGI AkkadischeGlossareUndIndices={afoRecords} />
          {AfoRegisterRedirectBox}
          {AfoRegisterCredit}
        </>
      ),
    },
  ].filter((section): section is WordEntrySectionContent => Boolean(section))
}

export default function wordEntrySections(
  word: Word,
  wordService: WordService,
): WordEntrySectionContent[] {
  return [...cdaSection(word, wordService), ...sourceSections(word)]
}
