import React from 'react'
import { CorpusLinks, LadEntry } from 'dictionary/domain/Word'
import { archibabUrl, dapcaUrl, oraccUrl } from 'dictionary/domain/corpusLinks'
import CorpusChip from 'dictionary/ui/display/CorpusChip'
import LadLink from 'dictionary/ui/display/LadLink'
import 'dictionary/ui/display/wordEntry.sass'

export function hasCorpusLinks(links?: CorpusLinks): boolean {
  return Boolean(
    links &&
    (links.dapca ||
      (links.archibab ?? []).length > 0 ||
      (links.oracc ?? []).length > 0),
  )
}

export default function WordCorpusLinks({
  wordId,
  links = {},
  ladEntries = [],
}: {
  wordId: string
  links?: CorpusLinks
  ladEntries?: readonly LadEntry[]
}): JSX.Element {
  if (ladEntries.length === 0 && !hasCorpusLinks(links)) {
    return <></>
  }
  return (
    <div
      className="word-entry__corpora"
      role="group"
      aria-label="Other dictionaries and text corpora"
    >
      <span className="word-entry__corpora-label">Look up in</span>
      {ladEntries.map((entry) => (
        <LadLink key={entry.id} entry={entry} />
      ))}
      {links.dapca && (
        <CorpusChip
          href={dapcaUrl(wordId)}
          name="DAPCA"
          title={`DAPCA: the attestations of ${wordId}`}
        />
      )}
      {(links.archibab ?? []).map((link) => (
        <CorpusChip
          key={`archibab-${link.lemma}`}
          href={archibabUrl(link)}
          name="ARCHIBAB"
          title={`ARCHIBAB: texts with the lemma ${link.lemma}`}
        >
          <em>{link.lemma}</em> &ldquo;{link.meaning}&rdquo;
        </CorpusChip>
      ))}
      {(links.oracc ?? []).map((link) => (
        <CorpusChip
          key={`oracc-${link.id}`}
          href={oraccUrl(link)}
          name="Oracc"
          title={`Oracc: ${link.citationForm} [${link.guideWord}]`}
        >
          <em>{link.citationForm}</em> &ldquo;{link.guideWord}&rdquo;
        </CorpusChip>
      ))}
    </div>
  )
}
