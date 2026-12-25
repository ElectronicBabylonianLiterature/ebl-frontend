import React from 'react'
import { Link } from 'react-router-dom'
import { ReferenceDto } from 'bibliography/domain/referenceDto'
import { lexicographicalIndexUrl } from 'dictionary/domain/lexicographicalIndex'
import GroupedWordReferences from 'dictionary/ui/display/GroupedWordReferences'
import WordReferenceList from 'dictionary/ui/display/WordReferenceList'
import 'dictionary/ui/display/wordEntry.sass'

export default function WordReferences({
  references,
}: {
  references: readonly ReferenceDto[]
}): JSX.Element {
  const isGrouped = references.some((reference) => reference.group)
  return (
    <>
      {isGrouped ? (
        <GroupedWordReferences references={references} />
      ) : (
        <WordReferenceList references={references} />
      )}
      <p className="word-entry__credit">
        The bibliography was compiled and indexed partly with the use of AI.{' '}
        <Link to={lexicographicalIndexUrl}>About this index</Link>
      </p>
    </>
  )
}
