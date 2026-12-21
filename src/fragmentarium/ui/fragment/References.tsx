import React, { useContext, useLayoutEffect, useState } from 'react'
import { EditionDraftContext } from 'fragmentarium/ui/edition/EditionDraft'
import { Button, Form } from 'react-bootstrap'
import _ from 'lodash'
import Reference from 'bibliography/domain/Reference'
import ReferencesForm, {
  defaultReference,
} from 'bibliography/ui/ReferencesForm'
import BibliographyEntry from 'bibliography/domain/BibliographyEntry'

type Props = {
  searchBibliography(query: string): Promise<readonly BibliographyEntry[]>
  references: readonly Reference[]
  disabled?: boolean
  updateReferences(references: readonly Reference[]): void
}

export default function References({
  searchBibliography,
  references,
  updateReferences,
  disabled = false,
}: Props): JSX.Element {
  const { metadata } = useContext(EditionDraftContext)
  const [edits, setEdits] = useState(metadata?.current.references)
  const [empty] = useState(() => [defaultReference()])
  const value = edits ?? (references.length ? references : empty)
  const saved = _.isEqual(references, value)

  useLayoutEffect(() => {
    if (metadata) metadata.current.references = saved ? undefined : edits
  }, [metadata, saved, edits])

  function submit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    updateReferences(value)
  }

  return (
    <Form onSubmit={submit} data-testid="references-form">
      <ReferencesForm
        value={value}
        onChange={setEdits}
        searchBibliography={searchBibliography}
      />
      <Button type="submit" variant="primary" disabled={disabled || saved}>
        Save
      </Button>
    </Form>
  )
}
