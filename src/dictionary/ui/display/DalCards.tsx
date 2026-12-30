import React from 'react'
import _ from 'lodash'
import ExternalLink from 'common/ui/ExternalLink'
import { DalRecord } from 'dictionary/domain/Word'
import { dalUrl } from 'dictionary/domain/corpusLinks'
import SanitizedHtml from 'dictionary/ui/display/SanitizedHtml'
import { DalCredit } from 'dictionary/ui/display/WordSourceCredits'
import 'dictionary/ui/display/wordEntry.sass'

function DalFact({
  term,
  html,
}: {
  term: string
  html?: string | null
}): JSX.Element {
  return html ? (
    <>
      <dt>{term}</dt>
      <dd>
        <SanitizedHtml html={html} />
      </dd>
    </>
  ) : (
    <></>
  )
}

function lastEditedText(lastEdited: DalRecord['lastEdited']): string {
  return _.castArray(lastEdited ?? []).join(', ')
}

function DalCard({ record }: { record: DalRecord }): JSX.Element {
  return (
    <article className="word-entry__card" id={`dal-${record.id}`}>
      <header className="word-entry__card-head">
        <span className="word-entry__card-id">{record.id}</span>
        <span className="word-entry__card-lemma">
          <SanitizedHtml html={record.lemma} />
        </span>
        <SanitizedHtml html={record.translation} />
        {record.pos && <span className="word-entry__tag">{record.pos}</span>}
        {record.id.startsWith('PN') && (
          <span
            className="word-entry__tag word-entry__tag--new"
            title="DAL numbers starting PN mark lemmata new in DAL"
          >
            new in DAL
          </span>
        )}
        <ExternalLink
          className="word-entry__card-link"
          href={dalUrl(record.id)}
        >
          Open in DAL
        </ExternalLink>
      </header>
      <dl className="word-entry__facts">
        {_.toPairs(record.references ?? {}).map(([dictionary, citation]) => (
          <DalFact key={dictionary} term={dictionary} html={citation} />
        ))}
        <DalFact term="Bibliography" html={record.bibliography} />
        <DalFact term="Discussion" html={record.discussion} />
        <DalFact term="Last edited" html={lastEditedText(record.lastEdited)} />
      </dl>
    </article>
  )
}

export default function DalCards({
  records,
}: {
  records: readonly DalRecord[]
}): JSX.Element {
  return (
    <>
      {records.map((record) => (
        <DalCard key={record.id} record={record} />
      ))}
      {DalCredit}
    </>
  )
}
