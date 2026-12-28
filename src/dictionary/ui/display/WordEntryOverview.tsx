import React from 'react'
import Word from 'dictionary/domain/Word'
import WordFormsList from 'dictionary/ui/display/WordFormsList'
import WordCorpusLinks from 'dictionary/ui/display/WordCorpusLinks'
import { SingleDerivative } from 'dictionary/ui/display/WordDisplayParts'
import WordRoots from 'dictionary/ui/display/WordRoots'
import MetadataItem from 'dictionary/ui/display/WordMetadataItem'
import WordEtymology from 'dictionary/ui/display/WordEtymology'
import WordAttestation from 'dictionary/ui/display/WordAttestation'
import 'dictionary/ui/display/wordEntry.sass'

function WordMetadata({ word }: { word: Word }): JSX.Element {
  const roots = (word.roots ?? []).filter((root) => root.length > 0)
  return (
    <div className="word-entry__metadata">
      {roots.length > 0 && (
        <MetadataItem label="Root">
          <WordRoots roots={roots} />
        </MetadataItem>
      )}
      {word.forms.length > 0 && (
        <MetadataItem label="Other forms">
          <WordFormsList forms={word.forms} />
        </MetadataItem>
      )}
      {word.derivedFrom && (
        <MetadataItem label="Derived from">
          <SingleDerivative {...word.derivedFrom} />
        </MetadataItem>
      )}
      <WordEtymology entries={word.sed ?? []} />
      <WordAttestation attestedIn={word.attestedIn} />
    </div>
  )
}

export default function WordEntryOverview({
  word,
}: {
  word: Word
}): JSX.Element {
  return (
    <div className="word-entry__overview" id="top">
      {word.isGhostWord && (
        <div className="alert alert-secondary">
          Ghost word: listed by a dictionary, but not an Akkadian word.
        </div>
      )}
      <WordMetadata word={word} />
      <WordCorpusLinks
        wordId={word._id}
        links={word.corpusLinks}
        ladEntries={word.lad}
      />
    </div>
  )
}
