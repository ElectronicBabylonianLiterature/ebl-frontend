import React, { PropsWithChildren } from 'react'
import ExternalLink from 'common/ui/ExternalLink'
import { CorpusLinks } from 'dictionary/domain/Word'
import {
  archibabUrl,
  dapcaUrl,
  ladUrl,
  oraccUrl,
} from 'dictionary/domain/corpusLinks'
import { findWordSource } from 'dictionary/domain/wordSources'
import 'dictionary/ui/display/wordEntry.sass'

function CorpusChip({
  href,
  name,
  title,
  children,
}: PropsWithChildren<{
  href: string
  name: string
  title: string
}>): JSX.Element {
  return (
    <ExternalLink className="word-entry__corpus" href={href} title={title}>
      <span className="word-entry__corpus-name">{name}</span>
      {children && (
        <span className="word-entry__corpus-detail">{children}</span>
      )}
    </ExternalLink>
  )
}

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
  ladIds = [],
}: {
  wordId: string
  links?: CorpusLinks
  ladIds?: readonly string[]
}): JSX.Element {
  if (ladIds.length === 0 && !hasCorpusLinks(links)) {
    return <></>
  }
  return (
    <div
      className="word-entry__corpora"
      role="group"
      aria-label="Other dictionaries and text corpora"
    >
      <span className="word-entry__corpora-label">Look up in</span>
      {ladIds.map((ladId) => (
        <CorpusChip
          key={ladId}
          href={ladUrl(ladId)}
          name="LAD"
          title={`${findWordSource('LAD').title}: ${ladId}`}
        >
          {ladIds.length > 1 && ladId}
        </CorpusChip>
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
