import React from 'react'
import _ from 'lodash'
import { ReferenceDto } from 'bibliography/domain/referenceDto'
import Reference from 'bibliography/domain/Reference'
import createReference from 'bibliography/application/createReference'
import CompactCitation from 'bibliography/ui/CompactCitation'
import 'dictionary/ui/display/wordEntry.sass'

export function groupWordReferences(
  references: readonly ReferenceDto[],
): Reference[][] {
  const sorted = _.sortBy(
    references.map(createReference),
    (reference) => -(parseInt(reference.year, 10) || 0),
  )
  return _.values(_.groupBy(sorted, (reference) => reference.id))
}

export default function WordReferences({
  references,
}: {
  references: readonly ReferenceDto[]
}): JSX.Element {
  return (
    <>
      <ol className="word-entry__references">
        {groupWordReferences(references).map((group) => (
          <li key={group[0].id}>
            <CompactCitation references={group} inlineNotes />
          </li>
        ))}
      </ol>
      <p className="word-entry__credit">
        The bibliography was compiled and indexed partly with the use of AI.
      </p>
    </>
  )
}
