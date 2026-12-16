import React from 'react'
import { SumerianWord } from 'sumerian-dictionary/domain/SumerianWord'
import { Rendering } from 'sumerian-dictionary/domain/SumerianWordParts'
import {
  getEpsd2FiledWord,
  getSignedRenderings,
  removeLanguageTags,
  SignedRenderingKind,
  splitGlossedSpelling,
} from 'sumerian-dictionary/domain/sumerianSigns'
import { getDoubtfulBaseTitle } from 'sumerian-dictionary/ui/sumerianSignTitles'
import SumerianSignSequence from 'sumerian-dictionary/ui/SumerianSignChips'
import { SectionNote } from 'sumerian-dictionary/ui/SumerianWordParts'

function GlossedSpelling({ spelling }: { spelling: string }): JSX.Element {
  return (
    <>
      {splitGlossedSpelling(spelling).map((piece, index) =>
        piece.gloss ? (
          <sup key={index} className="SumerianDictionary__gloss-spelling">
            {piece.text}
          </sup>
        ) : (
          <React.Fragment key={index}>{piece.text}</React.Fragment>
        ),
      )}
    </>
  )
}

function UntaggedSpelling({ spelling }: { spelling: string }): JSX.Element {
  const shown = removeLanguageTags(spelling)
  return shown === spelling ? (
    <GlossedSpelling spelling={spelling} />
  ) : (
    <span title={`ePSD2 writes: ${spelling}`}>
      <GlossedSpelling spelling={shown} />
    </span>
  )
}

function SpellingCell({
  rendering,
  filedWord,
}: {
  rendering: Rendering
  filedWord: string
}): JSX.Element {
  const spelling = <UntaggedSpelling spelling={rendering.spelling} />
  return (
    <td>
      <span className="SumerianDictionary__translit">
        {rendering.doubtful ? (
          <span
            className="SumerianDictionary__doubtful"
            title={getDoubtfulBaseTitle(filedWord)}
          >
            {spelling}
            <sup>?</sup>
          </span>
        ) : (
          spelling
        )}
      </span>
      {rendering.printed && rendering.printed !== rendering.spelling && (
        <span className="SumerianDictionary__printed">
          printed{' '}
          <span className="SumerianDictionary__translit">
            {rendering.printed}
          </span>
        </span>
      )}
    </td>
  )
}

function getFiledWord(word: SumerianWord): string {
  return getEpsd2FiledWord(
    word.sources.epsd2?.headword ?? '',
    word.citationForm,
  )
}

function SignSpellings({
  word,
  kind,
}: {
  word: SumerianWord
  kind: SignedRenderingKind
}): JSX.Element {
  const filedWord = getFiledWord(word)
  return (
    <table className="SumerianDictionary__forms SumerianDictionary__sign-spellings">
      <thead>
        <tr>
          <th>Spelling</th>
          <th>Signs, in order</th>
        </tr>
      </thead>
      <tbody>
        {getSignedRenderings(word.renderings, kind).map((rendering, index) => (
          <tr key={index}>
            <SpellingCell rendering={rendering} filedWord={filedWord} />
            <td>
              <SumerianSignSequence positions={rendering.signs} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

export function KeySigns({ word }: { word: SumerianWord }): JSX.Element {
  return <SignSpellings word={word} kind="key" />
}

export function VariantSigns({ word }: { word: SumerianWord }): JSX.Element {
  return <SignSpellings word={word} kind="variant" />
}

export function BaseSigns({ word }: { word: SumerianWord }): JSX.Element {
  return <SignSpellings word={word} kind="base" />
}

export function SignsNote({ word }: { word: SumerianWord }): JSX.Element {
  const hasDoubtfulBase = getSignedRenderings(word.renderings, 'base').some(
    (rendering) => rendering.doubtful,
  )
  return (
    <SectionNote>
      Each spelling of the word, with the signs it is written with, in the order
      they are written; each sign as eBL&apos;s sign list identifies the reading
      (OGSL only where eBL does not carry it, and then labelled OGSL), and links
      to it; where eBL gives a sign no character, its MesZL number, or else its
      LAK number, stands in its place. A consonant Attinger writes for the
      word&apos;s ending is grammar, not a sign, and is shown dashed.{' '}
      <b>A gloss</b> — signs written small beside the word to say how it is
      pronounced,{' '}
      <span className="SumerianDictionary__translit">{'{+zi-ku-um}'}</span> in
      Oracc&apos;s notation, raised in Attinger&apos;s print — is shown as its
      signs, bracketed and marked <i>gloss</i>, where the tablet writes them.
      Where Attinger brackets part of a sign —{' '}
      <span className="SumerianDictionary__translit">(m)e</span>,{' '}
      <span className="SumerianDictionary__translit">e(n)</span> — the tablet
      writes the whole sign, and the bracketed sound, shown faint, belongs to
      the word before or after; his printed form stays beside the spelling.
      {hasDoubtfulBase && (
        <>
          {' '}
          <span className="SumerianDictionary__doubtful">
            A spelling marked <sup>?</sup>
          </span>{' '}
          is one ePSD2 files under this word that a review found cannot write
          it; it is kept as ePSD2 has it.
        </>
      )}
    </SectionNote>
  )
}
