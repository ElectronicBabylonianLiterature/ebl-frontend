import React from 'react'
import _ from 'lodash'
import { ReferenceDto } from 'bibliography/domain/referenceDto'
import Reference from 'bibliography/domain/Reference'
import createReference from 'bibliography/application/createReference'
import CompactCitation from 'bibliography/ui/CompactCitation'

export function groupWordReferences(
  references: readonly ReferenceDto[],
): Reference[][] {
  const sorted = _.sortBy(
    references.map(createReference),
    (reference) => -(parseInt(reference.year, 10) || 0),
  )
  return _.values(_.groupBy(sorted, (reference) => reference.id))
}

export default function WordReferenceList({
  references,
  limit = Infinity,
}: {
  references: readonly ReferenceDto[]
  limit?: number
}): JSX.Element {
  return (
    <ol className="word-entry__references">
      {groupWordReferences(references)
        .slice(0, limit)
        .map((group) => (
          <li key={group[0].id}>
            <CompactCitation references={group} inlineNotes />
          </li>
        ))}
    </ol>
  )
}
