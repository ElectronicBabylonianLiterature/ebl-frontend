import React from 'react'
import { SumerianWord } from 'sumerian-dictionary/domain/SumerianWord'
import { Rendering } from 'sumerian-dictionary/domain/SumerianWordParts'
import {
  getEpsd2FiledWord,
  getSignedRenderings,
  hasLanguageTags,
  removeLanguageTags,
  SignedRenderingKind,
  splitGlossedSpelling,
} from 'sumerian-dictionary/domain/sumerianSigns'
import { getDoubtfulBaseTitle } from 'sumerian-dictionary/ui/sumerianSignTitles'
import SumerianSignSequence from 'sumerian-dictionary/ui/SumerianSignChips'
import {
  ExplanationArea,
  ExplanationButton,
  useExplanationDisclosure,
} from 'sumerian-dictionary/ui/SumerianExplanation'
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

function SpellingText({ rendering }: { rendering: Rendering }): JSX.Element {
  const shown = removeLanguageTags(rendering.spelling)
  const spelling = <GlossedSpelling spelling={shown} />
  return (
    <span className="SumerianDictionary__translit">
      {rendering.doubtful ? (
        <span className="SumerianDictionary__doubtful">
          {spelling}
          <sup>?</sup>
          <span className="visually-hidden"> (doubtful)</span>
        </span>
      ) : (
        spelling
      )}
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
  const disclosure = useExplanationDisclosure()
  return (
    <td>
      <ExplanationArea disclosure={disclosure}>
        <SpellingText rendering={rendering} />
        {rendering.doubtful && (
          <ExplanationButton
            explanation={{
              id: rendering.spelling,
              label: removeLanguageTags(rendering.spelling),
              text: getDoubtfulBaseTitle(filedWord),
            }}
            disclosure={disclosure}
          />
        )}
        {hasLanguageTags(rendering.spelling) && (
          <small className="SumerianDictionary__tagged-spelling">
            ePSD2: <code>{rendering.spelling}</code>
          </small>
        )}
        {rendering.printed && rendering.printed !== rendering.spelling && (
          <span className="SumerianDictionary__printed">
            printed{' '}
            <span className="SumerianDictionary__translit">
              {rendering.printed}
            </span>
          </span>
        )}
      </ExplanationArea>
    </td>
  )
}

export function SignSpellings({
  word,
  kind,
}: {
  word: SumerianWord
  kind: SignedRenderingKind
}): JSX.Element {
  const filedWord = getEpsd2FiledWord(word)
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

function describeBases(bases: readonly Rendering[]): {
  hasDoubtfulBase: boolean
  hasLanguageTags: boolean
} {
  return {
    hasDoubtfulBase: bases.some((base) => base.doubtful),
    hasLanguageTags: bases.some(({ spelling }) => hasLanguageTags(spelling)),
  }
}

export function SignsNote({ word }: { word: SumerianWord }): JSX.Element {
  const { hasDoubtfulBase, hasLanguageTags } = describeBases(
    getSignedRenderings(word.renderings, 'base'),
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
      {hasLanguageTags && (
        <>
          {' '}
          ePSD2&apos;s language tags, such as{' '}
          <span className="SumerianDictionary__translit">%sux:</span>, are left
          out of its bases; the line under such a base gives ePSD2&apos;s
          spelling in full.
        </>
      )}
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
