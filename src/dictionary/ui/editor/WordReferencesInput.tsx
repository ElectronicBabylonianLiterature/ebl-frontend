import React from 'react'
import _ from 'lodash'
import { ReferenceDto } from 'bibliography/domain/referenceDto'
import Reference from 'bibliography/domain/Reference'
import BibliographyEntry from 'bibliography/domain/BibliographyEntry'
import createReference from 'bibliography/application/createReference'
import serializeReference from 'bibliography/application/serializeReference'
import ReferencesForm from 'bibliography/ui/ReferencesForm'

export function toReferenceDto(reference: Reference): ReferenceDto {
  return {
    ...serializeReference(reference),
    document: reference.document.toCslData(),
  }
}

export function keepGroups(
  references: readonly ReferenceDto[],
  previous: readonly ReferenceDto[],
): ReferenceDto[] {
  const unused = [...previous]
  const take = (
    matches: (candidate: ReferenceDto) => boolean,
  ): ReferenceDto | undefined => _.pullAt(unused, unused.findIndex(matches))[0]
  const exact = references.map((reference) =>
    take(
      ({ id, pages, notes }) =>
        id === reference.id &&
        pages === reference.pages &&
        notes === reference.notes,
    ),
  )
  return references.map((reference, index) => {
    const group = (exact[index] ?? take(({ id }) => id === reference.id))?.group
    return group ? { ...reference, group } : reference
  })
}

export default function WordReferencesInput({
  value,
  onChange,
  searchBibliography,
}: {
  value: readonly ReferenceDto[]
  onChange: (references: ReferenceDto[]) => void
  searchBibliography: (
    query: string,
  ) => Promise<ReadonlyArray<BibliographyEntry>>
}): JSX.Element {
  return (
    <ReferencesForm
      label="References"
      value={value.map(createReference)}
      onChange={(references) =>
        onChange(keepGroups(references.map(toReferenceDto), value))
      }
      searchBibliography={searchBibliography}
    />
  )
}
