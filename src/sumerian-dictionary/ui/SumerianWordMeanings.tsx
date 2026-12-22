import React from 'react'
import { SumerianWord } from 'sumerian-dictionary/domain/SumerianWord'

function SenseList({
  senses,
}: {
  senses: readonly { readonly meaning: string; readonly lang: string }[]
}): JSX.Element {
  return (
    <ol className="SumerianDictionary__senses">
      {senses.map((sense, index) => (
        <li key={index} lang={sense.lang}>
          {sense.meaning}
        </li>
      ))}
    </ol>
  )
}

export function AttingerMeanings({
  word,
}: {
  word: SumerianWord
}): JSX.Element {
  return <SenseList senses={word.attingerSenses} />
}

export function Epsd2Meanings({ word }: { word: SumerianWord }): JSX.Element {
  return <SenseList senses={word.epsd2Senses} />
}
