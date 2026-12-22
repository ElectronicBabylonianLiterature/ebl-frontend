import React from 'react'
import { SumerianWord } from 'sumerian-dictionary/domain/SumerianWord'
import { getKeyRenderingSpellings } from 'sumerian-dictionary/domain/sumerianRendering'
import { AttingerForm } from 'sumerian-dictionary/domain/SumerianWordParts'
import SumerianCuneiform from 'sumerian-dictionary/ui/SumerianCuneiform'
import {
  ExplanationArea,
  useExplanationDisclosure,
} from 'sumerian-dictionary/ui/SumerianExplanation'

export function CitationForms({ word }: { word: SumerianWord }): JSX.Element {
  const disclosure = useExplanationDisclosure()
  return (
    <ExplanationArea disclosure={disclosure}>
      <ul className="SumerianDictionary__links">
        {getKeyRenderingSpellings(word.renderings).map((spelling) => (
          <li key={spelling} className="SumerianDictionary__pill">
            <span className="SumerianDictionary__translit">{spelling}</span>
            <SumerianCuneiform
              renderings={word.renderings}
              query={{ source: 'attinger', kind: 'key', spelling }}
              disclosure={disclosure}
            />
          </li>
        ))}
      </ul>
    </ExplanationArea>
  )
}

function VariantSpelling({
  word,
  form,
}: {
  word: SumerianWord
  form: AttingerForm
}): JSX.Element {
  const disclosure = useExplanationDisclosure()
  return (
    <ExplanationArea disclosure={disclosure}>
      <div className="SumerianDictionary__variant-head">
        <span className="SumerianDictionary__translit">{form.spelling}</span>
        <SumerianCuneiform
          renderings={word.renderings}
          query={{
            source: 'attinger',
            kind: 'variant',
            spelling: form.spelling,
          }}
          disclosure={disclosure}
        />
      </div>
      {form.attestations && (
        <p className="SumerianDictionary__attestations">{form.attestations}</p>
      )}
    </ExplanationArea>
  )
}

export function VariantSpellings({
  word,
}: {
  word: SumerianWord
}): JSX.Element {
  return (
    <ul className="SumerianDictionary__variants">
      {word.attingerForms.map((form, index) => (
        <li key={index}>
          <VariantSpelling word={word} form={form} />
        </li>
      ))}
    </ul>
  )
}

export function EmesalForms({ word }: { word: SumerianWord }): JSX.Element {
  return (
    <ul className="SumerianDictionary__links">
      {word.emesal.map((emesal, index) => (
        <li
          key={index}
          className="SumerianDictionary__pill SumerianDictionary__translit"
        >
          {emesal.form}
        </li>
      ))}
    </ul>
  )
}
