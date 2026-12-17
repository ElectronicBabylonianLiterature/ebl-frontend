import React from 'react'
import { Button, ButtonGroup } from 'react-bootstrap'
import Spinner from 'common/ui/Spinner'
import HelpTrigger from 'common/ui/HelpTrigger'
import Help from 'fragmentarium/ui/image-annotation/annotation-tool/Help'

export default function FragmentAnnotationToolbar({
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
          disabled={isWriting}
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

      <ButtonGroup className={'ml-3 '} vertical size={'sm'}>
        <Button variant="outline-dark" disabled>
          Mode: {isChangeExistingMode ? 'change existing' : 'default'}
        </Button>
      </ButtonGroup>
      <HelpTrigger overlay={Help()} className={'m-2'} />
      <span className="text-danger">&#8592; Please read this!</span>
    </>
  )
}
