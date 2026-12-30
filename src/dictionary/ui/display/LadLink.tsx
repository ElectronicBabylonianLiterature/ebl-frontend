import React from 'react'
import { LadEntry } from 'dictionary/domain/Word'
import { ladUrl } from 'dictionary/domain/corpusLinks'
import { findWordSource } from 'dictionary/domain/wordSources'
import CorpusChip from 'dictionary/ui/display/CorpusChip'

const HOMONYM = /\s+([IVX]+)$/

export default function LadLink({ entry }: { entry: LadEntry }): JSX.Element {
  const homonym = HOMONYM.exec(entry.lemma)?.[1]
  return (
    <CorpusChip
      href={ladUrl(entry.id)}
      name="LAD"
      title={`${findWordSource('LAD').title}: ${entry.id} (CC BY-NC-ND 4.0)`}
    >
      <em>{entry.lemma.replace(HOMONYM, '')}</em>
      {homonym && ` ${homonym}`}
      {entry.meaning && <> &ldquo;{entry.meaning}&rdquo;</>}
    </CorpusChip>
  )
}
