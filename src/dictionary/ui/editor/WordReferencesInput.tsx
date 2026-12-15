import React from 'react'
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
      onChange={(references) => onChange(references.map(toReferenceDto))}
      searchBibliography={searchBibliography}
    />
  )
}
