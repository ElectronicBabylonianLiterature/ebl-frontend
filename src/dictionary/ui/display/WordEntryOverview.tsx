import React from 'react'
import Word from 'dictionary/domain/Word'
import WordService from 'dictionary/application/WordService'
import { wordOrigins } from 'dictionary/domain/wordSources'
import WordOriginBadges from 'dictionary/ui/display/WordOriginBadges'
import WordFormsList from 'dictionary/ui/display/WordFormsList'
import WordCorpusLinks from 'dictionary/ui/display/WordCorpusLinks'
import {
  Join,
  Logogram,
  SingleDerivative,
} from 'dictionary/ui/display/WordDisplayParts'
import MetadataItem from 'dictionary/ui/display/WordMetadataItem'
import WordNominalPattern from 'dictionary/ui/display/WordNominalPattern'
import WordCreationNotice from 'dictionary/ui/display/WordCreationNotice'
import 'dictionary/ui/display/wordEntry.sass'

function WordMetadata({
  word,
  wordService,
}: {
  word: Word
  wordService: WordService
}): JSX.Element {
  return (
    <div className="word-entry__metadata">
      {word.forms.length > 0 && (
        <MetadataItem label="Other forms">
          <WordFormsList forms={word.forms} />
        </MetadataItem>
      )}
      {word.derivedFrom && (
        <>
          <MetadataItem label="Derived from">
            <SingleDerivative {...word.derivedFrom} />
          </MetadataItem>
          <WordNominalPattern
            word={word}
            derivedFrom={word.derivedFrom}
            wordService={wordService}
          />
        </>
      )}
      {word.logograms.length > 0 && (
        <MetadataItem label="Logograms">
          <Join list={word.logograms} separator={', '} Component={Logogram} />
        </MetadataItem>
      )}
      {word.roots && word.roots.length > 0 && (
        <MetadataItem label="Roots">{word.roots.join(', ')}</MetadataItem>
      )}
    </div>
  )
}

export default function WordEntryOverview({
  word,
  wordService,
}: {
  word: Word
  wordService: WordService
}): JSX.Element {
  return (
    <div className="word-entry__overview" id="top">
      {word.createdFrom && (
        <WordCreationNotice createdFrom={word.createdFrom} />
      )}
      {word.isGhostWord && (
        <div className="alert alert-secondary">
          Ghost word: listed by a dictionary, but not an Akkadian word.
        </div>
      )}
      <WordOriginBadges origins={wordOrigins(word)} />
      <WordMetadata word={word} wordService={wordService} />
      <WordCorpusLinks wordId={word._id} links={word.corpusLinks} />
    </div>
  )
}
