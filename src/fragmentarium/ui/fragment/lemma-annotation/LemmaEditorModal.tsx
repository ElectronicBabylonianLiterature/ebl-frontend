import React, { useContext, useEffect, useRef, useState } from 'react'
import SessionContext from 'auth/SessionContext'
import ProperNounCorrectionPanel from 'fragmentarium/ui/fragment/lemma-annotation/ProperNounCorrectionPanel'
import ExternalLink from 'common/ui/ExternalLink'
import WordService from 'dictionary/application/WordService'
import LemmaActionButton, {
  LemmaActionCallbacks,
} from 'fragmentarium/ui/fragment/lemma-annotation/LemmaAnnotationButton'
import LemmaAnnotationForm from 'fragmentarium/ui/fragment/lemma-annotation/LemmaAnnotationForm'
import ProperNounCreationPanel from 'fragmentarium/ui/fragment/lemma-annotation/ProperNounCreationPanel'
import EditableToken from 'fragmentarium/ui/fragment/linguistic-annotation/EditableToken'
import { annotationProcesses } from 'fragmentarium/ui/fragment/linguistic-annotation/TokenAnnotation'
import { LemmaOption } from 'fragmentarium/ui/lemmatization/lemmaOptions'
import { Button, Form, Spinner } from 'react-bootstrap'
import Word from 'dictionary/domain/Word'

interface Callbacks extends Omit<LemmaActionCallbacks, 'onCreateProperNoun'> {
  handleChange: (options: LemmaOption[] | null) => void
  selectNextToken: () => void
  selectPreviousToken: () => void
  autofillLemmas: () => void
  saveUpdates: () => void
  onProperNounCreated: (word: Word) => void
  onProperNounCorrected?: (word: Word) => void
  onConfirmMachineLemma?: () => void
}

export default function LemmaEditorModal({
  token,
  title,
  process,
  isDirty,
  needsReload = false,
  wordService,
  ...callbacks
}: {
  token: EditableToken | null
  title: string
  process: keyof typeof annotationProcesses | null
  isDirty: boolean
  needsReload?: boolean
  wordService: WordService
} & Callbacks): JSX.Element {
  const [showProperNamePanel, setShowProperNamePanel] = useState(false)
  const [correction, setCorrection] = useState<{ word: Word } | null>(null)
  const [correctionOpenerId, setCorrectionOpenerId] = useState<string | null>(
    null,
  )
  const correctionOpener = useRef<HTMLButtonElement>(null)
  const session = useContext(SessionContext)

  useEffect(() => {
    setShowProperNamePanel(false)
    setCorrection(null)
    setCorrectionOpenerId(null)
  }, [token?.indexInText])

  useEffect(() => {
    if (correction === null && correctionOpenerId !== null) {
      correctionOpener.current?.focus()
      setCorrectionOpenerId(null)
    }
  }, [correction, correctionOpenerId])

  const isProcessing = process !== null
  const tabletSaveBlocked = isProcessing || needsReload
  const personalNames = (token?.lemmas ?? [])
    .map((lemma) => lemma.word)
    .filter(
      (word): word is Word =>
        word !== null &&
        word.lemma.length === 1 &&
        (word.namedEntityTags?.includes('PN') === true ||
          word.pos?.includes('PN') === true),
    )
  const canCorrectPersonalName =
    session.isAllowedToWriteWords() &&
    callbacks.onProperNounCorrected !== undefined &&
    personalNames.length > 0
  const header = (
    <div className="border-bottom p-3 d-flex justify-content-between align-items-center">
      <h6 className="mb-0">{title}</h6>
      <ExternalLink
        href={
          'https://syncandshare.lrz.de/getlink/fiXLc2zR58m7STmn9cYTps/How%20to_%20Annotate%20Lemmas.pdf'
        }
      >
        How to Use{' '}
        <i className="fas fa-external-link-square-alt" aria-hidden="true"></i>
      </ExternalLink>
    </div>
  )

  const formBody = (
    <Form
      onSubmit={(event) => {
        event.preventDefault()
        token?.confirmSuggestion()
        callbacks.selectNextToken()
      }}
    >
      <Form.Group className={'lemmatizer__editor__row'}>
        {token && (
          <>
            <LemmaAnnotationForm
              key={JSON.stringify(token)}
              token={token}
              wordService={wordService}
              onChange={callbacks.handleChange}
              onTab={
                canCorrectPersonalName ? undefined : callbacks.selectNextToken
              }
              onShiftTab={callbacks.selectPreviousToken}
            />
            <LemmaActionButton
              token={token}
              {...callbacks}
              onCreateProperNoun={
                tabletSaveBlocked
                  ? undefined
                  : () => setShowProperNamePanel(true)
              }
            />
          </>
        )}
      </Form.Group>
    </Form>
  )

  const body = (
    <div className="p-3">
      {formBody}
      {token?.isUncheckedMachineLemma && callbacks.onConfirmMachineLemma && (
        <div className="d-flex align-items-center justify-content-between mb-2">
          <small>This lemma was set by a program and not yet checked.</small>
          <Button
            variant="outline-success"
            size="sm"
            disabled={tabletSaveBlocked}
            onClick={callbacks.onConfirmMachineLemma}
          >
            Confirm lemma
          </Button>
        </div>
      )}
      {canCorrectPersonalName &&
        personalNames.map((word) => (
          <Button
            key={word._id}
            ref={word._id === correctionOpenerId ? correctionOpener : undefined}
            variant="link"
            size="sm"
            disabled={isProcessing}
            onClick={() => {
              setCorrectionOpenerId(word._id)
              setCorrection({ word })
            }}
          >
            Correct personal name {word.lemma[0]}
          </Button>
        ))}
    </div>
  )

  const properNounCreationPanel =
    showProperNamePanel && token ? (
      <ProperNounCreationPanel
        wordService={wordService}
        onClose={() => setShowProperNamePanel(false)}
        onCreated={callbacks.onProperNounCreated}
        tabletSaveBlocked={tabletSaveBlocked}
      />
    ) : null

  const autofillButton = (
    <Button
      variant="outline-primary"
      disabled={tabletSaveBlocked || isDirty}
      onClick={callbacks.autofillLemmas}
      aria-label="autofill-lemmas"
    >
      <>
        <i className={'fas fa-wand-magic-sparkles'} aria-hidden="true"></i>
        &nbsp;
        {process === 'loadingLemmas' ? (
          <Spinner
            as="span"
            animation="border"
            size="sm"
            role="status"
            aria-hidden="true"
          />
        ) : (
          <>Autofill</>
        )}
      </>
    </Button>
  )

  const saveButton = (
    <Button
      variant="primary"
      disabled={tabletSaveBlocked || !isDirty}
      onClick={callbacks.saveUpdates}
      aria-label="save-updates"
    >
      {process === 'saving' ? (
        <Spinner
          as="span"
          animation="border"
          size="sm"
          role="status"
          aria-hidden="true"
        />
      ) : (
        <>Save</>
      )}
    </Button>
  )

  const footer = token ? (
    <div className="border-top p-3 d-flex justify-content-between lemmatizer__editor__footer">
      {!showProperNamePanel && !correction && (
        <>
          {autofillButton}
          {saveButton}
        </>
      )}
    </div>
  ) : null

  return (
    <div className="lemmatizer__editor">
      <div className="lemmatizer__modal">
        <div className="border rounded">
          {header}
          {!showProperNamePanel && !correction && body}
          {properNounCreationPanel}
          {correction && (
            <ProperNounCorrectionPanel
              key={correction.word._id}
              word={correction.word}
              wordService={wordService}
              onClose={() => setCorrection(null)}
              onCorrected={(word) => {
                callbacks.onProperNounCorrected?.(word)
                setCorrection((current) =>
                  current === correction ? null : current,
                )
              }}
            />
          )}
          {footer}
        </div>
      </div>
    </div>
  )
}
