import React, { useCallback, useState } from 'react'
import Word from 'dictionary/domain/Word'
import AppContent from 'common/ui/AppContent'
import { SectionCrumb, TextCrumb } from 'common/ui/Breadcrumbs'
import 'dictionary/ui/display/wordInformationDisplay.sass'
import withData, { WithoutData } from 'http/withData'
import LogogramsDisplay, {
  logogramsSection,
} from 'dictionary/ui/display/WordDisplayLogograms'
import WordService from 'dictionary/application/WordService'
import TextService from 'corpus/application/TextService'
import SignService from 'signs/application/SignService'
import CorpusLemmaLines from 'dictionary/ui/search/CorpusLemmaLines'
import WordTitle from 'dictionary/ui/display/WordTitle'
import FragmentLemmaLines from 'dictionary/ui/search/FragmentLemmaLines'
import FragmentService from 'fragmentarium/application/FragmentService'
import { HeadTags } from 'router/head'
import { useLocation } from 'react-router-dom'
import LazySection from 'common/ui/LazySection'
import {
  WordEntryNavigation,
  WordEntrySection,
  WordEntrySectionProps,
} from 'dictionary/ui/display/WordEntrySection'
import WordEntryOverview from 'dictionary/ui/display/WordEntryOverview'
import wordEntrySections from 'dictionary/ui/display/wordEntrySections'

const librarySection: WordEntrySectionProps = {
  id: 'library',
  title: 'Library Examples',
  legacyId: 'Ⅵ',
}
const corpusSection: WordEntrySectionProps = {
  id: 'corpus',
  title: 'Corpus Examples',
  legacyId: 'Ⅶ',
}

function decodeHash(hash: string): string {
  const id = hash.replace(/^#/, '')
  try {
    return decodeURIComponent(id)
  } catch {
    return id
  }
}

function isTargeted(section: WordEntrySectionProps, target: string): boolean {
  return target === section.id || target === section.legacyId
}

function LazyExamplesPlaceholder({ name }: { name: string }): JSX.Element {
  return <p className="ml-5 text-muted">{name} examples load as you scroll.</p>
}

function WordDisplay({
  word,
  wordService,
  textService,
  signService,
  fragmentService,
}: {
  word: Word
  wordService: WordService
  textService: TextService
  signService: SignService
  fragmentService: FragmentService
}): JSX.Element {
  const targetSection = decodeHash(useLocation().hash)
  const sections = wordEntrySections(word)
  const [hasLogograms, setHasLogograms] = useState(false)
  const showLogogramsLink = useCallback(() => setHasLogograms(true), [])
  return (
    <AppContent
      crumbs={[
        new SectionCrumb('Akkadian Dictionary'),
        new TextCrumb(word._id),
      ]}
      title={WordTitle({ word })}
    >
      <HeadTags
        title={`${word._id}: eBL`}
        description={`Information about the word ${word._id} in the electronic Babylonian Library (eBL).`}
      />
      <div className="ebl-consistent-links word-entry">
        <WordEntryOverview word={word} wordService={wordService} />
        <WordEntryNavigation
          sections={[
            ...sections,
            ...(hasLogograms ? [logogramsSection] : []),
            librarySection,
            corpusSection,
          ]}
        />
        {sections.map(({ content, ...section }) => (
          <WordEntrySection key={section.id} {...section}>
            {content}
          </WordEntrySection>
        ))}
        <LogogramsDisplay
          signService={signService}
          wordId={word._id}
          onLogogramsFound={showLogogramsLink}
        />
        <WordEntrySection {...librarySection}>
          <LazySection
            eager={isTargeted(librarySection, targetSection)}
            placeholder={<LazyExamplesPlaceholder name="Library" />}
          >
            <FragmentLemmaLines
              lemmaId={word._id}
              fragmentService={fragmentService}
            />
          </LazySection>
        </WordEntrySection>
        <WordEntrySection {...corpusSection}>
          <LazySection
            eager={isTargeted(corpusSection, targetSection)}
            placeholder={<LazyExamplesPlaceholder name="Corpus" />}
          >
            <CorpusLemmaLines textService={textService} lemmaId={word._id} />
          </LazySection>
        </WordEntrySection>
      </div>
    </AppContent>
  )
}
type Props = {
  data: Word
  wordService: WordService
  textService: TextService
  signService: SignService
  fragmentService: FragmentService
  wordId: string
}

export default withData<
  WithoutData<Props>,
  { wordId: string; wordService: WordService },
  Word
>(
  ({ data, wordService, textService, fragmentService, signService }) => (
    <WordDisplay
      wordService={wordService}
      textService={textService}
      signService={signService}
      word={data}
      fragmentService={fragmentService}
    />
  ),
  (props, signal) => props.wordService.find(props.wordId, signal),
)
