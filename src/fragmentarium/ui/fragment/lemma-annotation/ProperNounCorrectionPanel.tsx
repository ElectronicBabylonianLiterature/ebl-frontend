import React, { useState } from 'react'
import { Alert, Button, Form } from 'react-bootstrap'
import Word from 'dictionary/domain/Word'
import WordService from 'dictionary/application/WordService'

interface Props {
  word: Word
  wordService: Pick<WordService, 'correctProperNoun'>
  onClose: () => void
  onCorrected: (word: Word) => void
}

export default function ProperNounCorrectionPanel({
  word,
  wordService,
  onClose,
  onCorrected,
}: Props): JSX.Element {
  const original = word.lemma[0]
  const [value, setValue] = useState(original)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const lemma = value.trim().normalize('NFC')

  const save = (event: React.FormEvent): void => {
    event.preventDefault()
    if (saving || !lemma || lemma === original) return
    setSaving(true)
    setError(null)
    wordService
      .correctProperNoun(word._id, original, lemma)
      .then(onCorrected, (failure: Error) => {
        setError(failure)
        setSaving(false)
      })
  }

  return (
    <Form className="p-3" onSubmit={save}>
      <Form.Group controlId="correct-personal-name">
        <Form.Label>Correct existing personal name</Form.Label>
        <Form.Control
          autoFocus
          value={value}
          onChange={(event) => setValue(event.target.value)}
          disabled={saving}
        />
      </Form.Group>
      <p className="small">
        This changes the dictionary entry for all linked occurrences. Existing
        lemma identifiers and tablet annotations are preserved.
      </p>
      {error && <Alert variant="danger">{error.message}</Alert>}
      <Button
        type="button"
        variant="secondary"
        onClick={onClose}
        disabled={saving}
      >
        Cancel
      </Button>{' '}
      <Button type="submit" disabled={saving || !lemma || lemma === original}>
        {saving ? 'Saving correction…' : 'Save correction'}
      </Button>
    </Form>
  )
}
