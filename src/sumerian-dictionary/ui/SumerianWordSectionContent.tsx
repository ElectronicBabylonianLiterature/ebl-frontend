import React from 'react'
import { SumerianWord } from 'sumerian-dictionary/domain/SumerianWord'
import {
  SumerianSectionId,
  SumerianSubsectionDefinition,
  SumerianSubsectionId,
  SumerianWordSection,
} from 'sumerian-dictionary/ui/sumerianWordSections'
import {
  AttingerMeanings,
  Epsd2Meanings,
} from 'sumerian-dictionary/ui/SumerianWordMeanings'
import {
  CitationForms,
  EmesalForms,
  VariantSpellings,
} from 'sumerian-dictionary/ui/SumerianWordForms'
import {
  AttestedSpellings,
  RedirectedForms,
} from 'sumerian-dictionary/ui/SumerianWordFormLists'
import {
  Compounds,
  NameCompounds,
} from 'sumerian-dictionary/ui/SumerianWordCompounds'
import SumerianWordCitations from 'sumerian-dictionary/ui/SumerianWordCitations'
import { SumerianWordSeeAlso } from 'sumerian-dictionary/ui/SumerianWordReferences'
import {
  SignSpellings,
  SignsNote,
} from 'sumerian-dictionary/ui/SumerianWordSigns'
import SumerianSignsKey from 'sumerian-dictionary/ui/SumerianSignsKey'
import SumerianWordSources from 'sumerian-dictionary/ui/SumerianWordSources'
import {
  SectionNote,
  SumerianSubsection,
} from 'sumerian-dictionary/ui/SumerianWordParts'

type WordContent = (props: { word: SumerianWord }) => JSX.Element

type SectionContent = (props: {
  word: SumerianWord
  parts: readonly SumerianSubsectionDefinition[]
}) => JSX.Element

export const attingerEdition =
  'P. Attinger, Glossaire sumérien–français, revised version (manuscript)'

const subsectionContent: Record<SumerianSubsectionId, WordContent> = {
  'attinger-meanings': AttingerMeanings,
  'attinger-citation-forms': CitationForms,
  'attinger-aliases': RedirectedForms,
  'attinger-variants': VariantSpellings,
  'attinger-emesal': EmesalForms,
  'attinger-compounds': Compounds,
  'attinger-name-compounds': NameCompounds,
  'attinger-citations': SumerianWordCitations,
  'attinger-see-also': SumerianWordSeeAlso,
  'epsd2-meanings': Epsd2Meanings,
  'epsd2-spellings': AttestedSpellings,
}

function SubsectionContent({
  word,
  part,
}: {
  word: SumerianWord
  part: SumerianSubsectionDefinition
}): JSX.Element {
  if (part.signKind !== undefined) {
    return <SignSpellings word={word} kind={part.signKind} />
  }
  const Content = subsectionContent[part.id]
  return <Content word={word} />
}

function Subsections({
  word,
  parts,
}: {
  word: SumerianWord
  parts: readonly SumerianSubsectionDefinition[]
}): JSX.Element {
  return (
    <>
      {parts.map((part) => (
        <SumerianSubsection key={part.id} part={part} word={word}>
          <SubsectionContent word={word} part={part} />
        </SumerianSubsection>
      ))}
    </>
  )
}

function AttingerGlossaire({
  word,
  parts,
}: {
  word: SumerianWord
  parts: readonly SumerianSubsectionDefinition[]
}): JSX.Element {
  const entryId = word.sources.attinger?.entryId
  return (
    <>
      <SectionNote>
        {attingerEdition}
        {entryId && ` · entry ${entryId}`}. Everything in this section is
        Attinger’s.
      </SectionNote>
      <Subsections word={word} parts={parts} />
    </>
  )
}

function Signs({
  word,
  parts,
}: {
  word: SumerianWord
  parts: readonly SumerianSubsectionDefinition[]
}): JSX.Element {
  return (
    <>
      <SumerianSignsKey />
      <Subsections word={word} parts={parts} />
      <SignsNote word={word} />
    </>
  )
}

const sectionContent: Record<SumerianSectionId, SectionContent> = {
  attinger: AttingerGlossaire,
  epsd2: Subsections,
  signs: Signs,
  sources: SumerianWordSources,
}

function SumerianWordSectionContent({
  section,
  word,
}: {
  section: SumerianWordSection
  word: SumerianWord
}): JSX.Element {
  const Content = sectionContent[section.id]
  return <Content word={word} parts={section.parts} />
}

export default React.memo(SumerianWordSectionContent)
