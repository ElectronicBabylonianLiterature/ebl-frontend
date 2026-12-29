import React from 'react'
import { Button, ButtonGroup } from 'react-bootstrap'
import Spinner from 'common/ui/Spinner'
import HelpTrigger from 'common/ui/HelpTrigger'
import Help from 'fragmentarium/ui/image-annotation/annotation-tool/Help'

export default function FragmentAnnotationToolbar({
  atLimit = false,
  isGenerateAnnotationsLoading,
  isAutomaticSelected,
  isDeleting,
  isSaving,
  isWriting,
  displayCards,
  isChangeExistingMode,
  generateAnnotations,
  toggleAutomaticSelection,
  deleteAllAnnotations,
  saveCurrentAnnotations,
  toggleDisplayCards,
}: {
  atLimit?: boolean
  isGenerateAnnotationsLoading: boolean
  isAutomaticSelected: boolean
  isDeleting: boolean
  isSaving: boolean
  isWriting: boolean
  displayCards: boolean
  isChangeExistingMode: boolean
  generateAnnotations: () => void
  toggleAutomaticSelection: () => void
  deleteAllAnnotations: () => void
  saveCurrentAnnotations: () => void
  toggleDisplayCards: () => void
}): JSX.Element {
  return (
    <>
      <ButtonGroup className="flex-wrap" aria-label="Annotation tools">
        <Button
          variant="outline-dark"
          onClick={generateAnnotations}
          disabled={isWriting || atLimit}
        >
          {isGenerateAnnotationsLoading ? (
            <Spinner loading={true} />
          ) : (
            'Generate Annotations'
          )}
        </Button>
        <Button
          variant="outline-dark"
          aria-pressed={isAutomaticSelected}
          active={isAutomaticSelected}
          onClick={toggleAutomaticSelection}
        >
          Automatic Selection
        </Button>
        <Button
          variant="outline-dark"
          onClick={deleteAllAnnotations}
          disabled={isWriting}
        >
          {isDeleting ? <Spinner loading={true} /> : 'Delete all'}
        </Button>
        <Button
          variant="outline-dark"
          onClick={saveCurrentAnnotations}
          disabled={isWriting}
        >
          {isSaving ? <Spinner loading={true} /> : 'Save'}
        </Button>
        <Button
          aria-pressed={displayCards}
          active={displayCards}
          variant="outline-dark"
          onClick={toggleDisplayCards}
        >
          Show Card
        </Button>
      </ButtonGroup>

      <span className="ms-2">
        Mode: {isChangeExistingMode ? 'change existing' : 'default'}
      </span>
      <HelpTrigger overlay={Help()} className={'m-2'} />
      <span className="text-danger">&#8592; Please read this!</span>
    </>
  )
}
