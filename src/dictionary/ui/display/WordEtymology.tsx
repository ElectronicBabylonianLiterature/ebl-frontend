import React from 'react'
import _ from 'lodash'
import { SedEntry } from 'dictionary/domain/Word'
import ExternalLink from 'common/ui/ExternalLink'
import MetadataItem from 'dictionary/ui/display/WordMetadataItem'
import 'dictionary/ui/display/wordEntry.sass'

const database = 'Semitic Etymological Database Online'

const levels: Readonly<Record<string, string>> = {
  PS: 'Proto-Semitic',
  PWS: 'Proto-West Semitic',
  PCS: 'Proto-Central Semitic',
  PNWS: 'Proto-Northwest Semitic',
  PArm: 'Proto-Aramaic',
  PC: 'Proto-Canaanite',
  Areal: 'Areal Semitic',
}

function entryLabel({ level, form }: SedEntry): string {
  return (form && level && levels[level]) || 'Etymology'
}

function Reconstruction({
  entry: { form, reconstructionUrl },
}: {
  entry: SedEntry
}): JSX.Element {
  const text = <span className="word-entry__proto">{form}</span>
  return reconstructionUrl ? (
    <ExternalLink
      href={reconstructionUrl}
      title={`${database}: the reconstruction`}
      className="word-entry__proto-link"
    >
      {text}
    </ExternalLink>
  ) : (
    text
  )
}

export default function WordEtymology({
  entries,
}: {
  entries: readonly SedEntry[]
}): JSX.Element {
  return (
    <>
      {_.map(_.groupBy(entries, entryLabel), (group, label) => (
        <MetadataItem key={label} label={label}>
          {group.map((entry) => (
            <span key={entry.url} className="word-entry__etymology">
              {entry.form && <Reconstruction entry={entry} />}{' '}
              <ExternalLink
                href={entry.url}
                title={`${database}: the Akkadian word`}
                className="word-entry__sed"
              >
                SED <span aria-hidden="true">↗</span>
              </ExternalLink>
            </span>
          ))}
        </MetadataItem>
      ))}
    </>
  )
}
