import React, { useEffect, useState } from 'react'
import { Button, Form, Modal, Alert } from 'react-bootstrap'
import WordService from 'dictionary/application/WordService'
import Word from 'dictionary/domain/Word'
import { NAMED_ENTITY_TAGS } from 'dictionary/domain/namedEntityTags'
import {
  emptyMatchState,
  findMatchState,
  formatProperNounInput,
  MatchState,
  shouldDisableCreateButton,
  validateCreatedWord,
} from 'fragmentarium/ui/fragment/lemma-annotation/properNounCreation'

interface ProperNounCreationPanelProps {
  wordService: Pick<WordService, 'searchLemma' | 'createProperNoun'>
  onClose: () => void
  onCreated: (word: Word) => void
  tabletSaveBlocked?: boolean
}

export default function ProperNounCreationPanel({
  wordService,
  onClose,
  onCreated,
  tabletSaveBlocked = false,
}: ProperNounCreationPanelProps): JSX.Element {
  const [properNounInputValue, setProperNounInputValue] = useState('')
  const [namedEntityTag, setNamedEntityTag] = useState('')
  const [{ exactMatch, lengthMatch }, setMatchState] =
    useState<MatchState>(emptyMatchState)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    let cancelled = false

    if (!properNounInputValue.trim()) {
      setMatchState(emptyMatchState)
      return () => {
        cancelled = true
      }
    }

    wordService
      .searchLemma(properNounInputValue)
      .then((results) => {
        if (cancelled) {
          return
        }
        setMatchState(findMatchState(properNounInputValue, results))
      })
      .catch(() => {
        if (cancelled) {
          return
        }
        setMatchState(emptyMatchState)
      })

    return () => {
      cancelled = true
    }
  }, [properNounInputValue, wordService])

  const handleInputChange = (inputValue: string) => {
    setProperNounInputValue(formatProperNounInput(inputValue))
  }

  const handleCreate = () => {
    setError(null)
    setLoading(true)

    wordService
      .createProperNoun(properNounInputValue, namedEntityTag)
      .then((createdWord) => validateCreatedWord(createdWord))
      .then((createdWord) => {
        onCreated(createdWord)
        onClose()
      })
      .catch((creationError: Error) => {
        setError(creationError)
        setLoading(false)
      })
  }

  const hasInputValue = Boolean(properNounInputValue.trim())
  const hasExactMatch = Boolean(exactMatch)
  const hasNamedEntityTag = Boolean(namedEntityTag)
  const createDisabled = shouldDisableCreateButton({
    hasInputValue,
    hasExactMatch,
    hasNamedEntityTag,
    loading,
  })

  const properNounInput = (
    <>
      <Form.Label>Proper Noun Name</Form.Label>
      <Form.Control
        type="text"
        placeholder="Enter new proper noun"
        value={properNounInputValue}
        onChange={(event) => handleInputChange(event.target.value)}
        aria-label="properNoun-input"
        isInvalid={!!exactMatch}
      />
      {exactMatch && (
        <Form.Control.Feedback type="invalid">
          This lemma already exists: &quot;{exactMatch}&quot;
        </Form.Control.Feedback>
      )}
      {lengthMatch && !exactMatch && (
        <div className="small text-muted mt-2">
          A similar lemma exists: &quot;{lengthMatch}&quot;
        </div>
      )}
    </>
  )

  const namedEntityTagSelect = (
    <>
      <Form.Label className={'mt-3'}>
        Named entity (proper noun) type
      </Form.Label>
      <Form.Control
        as="select"
        value={namedEntityTag}
        onChange={(e) => setNamedEntityTag(e.target.value)}
        aria-label="properNoun-type-select"
      >
        <option value="">---</option>
        {Object.entries(NAMED_ENTITY_TAGS).map(([code, label]) => (
          <option key={code} value={code}>
            {label}
          </option>
        ))}
      </Form.Control>
    </>
  )

  const cancelButton = (
    <Button
      variant="secondary"
      onClick={onClose}
      aria-label="cancel-properNoun-creation"
    >
      Cancel
    </Button>
  )

  const createButton = (
    <Button
      variant="primary"
      disabled={createDisabled || tabletSaveBlocked}
      onClick={handleCreate}
      aria-label="save-properNoun-creation"
    >
      Create & Save
    </Button>
  )

  return (
    <>
      <Modal.Body className={'lemmatizer__editor__properNoun-panel'}>
        {error && <Alert variant="danger">{error.message}</Alert>}
        <Form.Group>
          {properNounInput}
          {namedEntityTagSelect}
        </Form.Group>
      </Modal.Body>
      <Modal.Footer className={'lemmatizer__editor__properNoun-footer'}>
        {cancelButton}
        {createButton}
      </Modal.Footer>
    </>
  )
}
