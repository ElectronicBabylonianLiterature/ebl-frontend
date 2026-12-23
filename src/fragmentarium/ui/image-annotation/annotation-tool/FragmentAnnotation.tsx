import type { CropFrame } from 'fragmentarium/ui/image-annotation/annotation-tool/cropBudget'
import React, { useLayoutEffect } from 'react'
import { createPortal } from 'react-dom'
import { Button } from 'react-bootstrap'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import {
  AnnotationSet,
  isBoundingBoxLargeEnough,
} from 'fragmentarium/domain/annotation'
import type { Draft } from 'fragmentarium/ui/image-annotation/AnnotationWorkspace'
import { AnnotationFragmentService } from 'fragmentarium/ui/image-annotation/annotation-tool/fragmentAnnotationStateTypes'
import FragmentAnnotationToolbar from 'fragmentarium/ui/image-annotation/annotation-tool/FragmentAnnotationToolbar'
import useFragmentAnnotationState from 'fragmentarium/ui/image-annotation/annotation-tool/useFragmentAnnotationState'
import Editor from 'fragmentarium/ui/image-annotation/annotation-tool/Editor'
import AnnotationSurface from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSurface'
import BoxControls from 'fragmentarium/ui/image-annotation/annotation-tool/BoxControls'
import { maximumAnnotations } from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationBoxes'

interface Props {
  tokens: ReadonlyArray<ReadonlyArray<AnnotationToken>>
  size: CropFrame
  initial: AnnotationSet
  restored?: Draft
  fragmentService: AnnotationFragmentService
  target: HTMLDivElement
  pan: boolean
  detailBlocked: boolean
  invalidate: (error: Error) => void
  setBusy: (busy: boolean) => void
  remember: (draft?: Draft) => void
}

export default function FragmentAnnotation({
  tokens,
  size,
  initial,
  restored,
  fragmentService,
  target,
  pan,
  detailBlocked,
  invalidate,
  setBusy,
  remember,
}: Props): JSX.Element {
  const state = useFragmentAnnotationState({
    size,
    tokens,
    initial,
    restored,
    fragmentService,
    invalidate,
  })
  const {
    annotations,
    annotation,
    annotationRevision,
    dirty,
    isWriting,
    isGenerateAnnotationsLoading,
  } = state
  useLayoutEffect(() => {
    remember(
      dirty
        ? { ...initial, annotations, annotationRevision, selection: annotation }
        : undefined,
    )
  }, [remember, dirty, annotations, annotationRevision, annotation, initial])
  useLayoutEffect(() => {
    setBusy(isWriting)
    return () => setBusy(false)
  }, [isWriting, setBusy])
  const tooSmall =
    annotation.geometry && !isBoundingBoxLargeEnough(annotation.geometry)
  const disabled =
    !state.authorized ||
    isWriting ||
    isGenerateAnnotationsLoading ||
    detailBlocked
  return (
    <>
      {state.error && (
        <div role="alert">Annotation request failed. {state.error.message}</div>
      )}
      <FragmentAnnotationToolbar
        atLimit={annotations.length >= maximumAnnotations}
        isGenerateAnnotationsLoading={isGenerateAnnotationsLoading}
        isAutomaticSelected={state.isAutomaticSelected}
        isDeleting={state.isDeleting}
        isSaving={state.isSaving}
        isWriting={disabled}
        displayCards={state.displayCards}
        isChangeExistingMode={state.isChangeExistingMode}
        generateAnnotations={state.generateAnnotations}
        toggleAutomaticSelection={state.toggleAutomaticSelection}
        deleteAllAnnotations={state.deleteAllAnnotations}
        saveCurrentAnnotations={state.saveCurrentAnnotations}
        toggleDisplayCards={state.toggleDisplayCards}
      />
      {isGenerateAnnotationsLoading && (
        <Button onClick={state.cancelGeneration}>Cancel generation</Button>
      )}
      <BoxControls state={state} disabled={disabled} />
      <p role="status">
        {dirty ? 'Unsaved changes. ' : ''}
        {state.toggled && 'Choose a reading to reassign this box.'}
        {tooSmall
          ? 'Draw a larger box. Each side must span at least 0.3% of the photograph.'
          : annotation.geometry
            ? 'Select a reading or press Escape to cancel.'
            : ''}
      </p>
      <Editor
        disabled={
          disabled || tooSmall || !(annotation.geometry || state.toggled)
        }
        annotation={state.toggled ?? annotation}
        onChange={state.onChange}
        handleSelection={state.handleSelection}
        hoveringAnnotation={state.hovering}
        annotations={annotations}
        tokens={tokens}
      />
      {createPortal(
        <AnnotationSurface
          state={state}
          disabled={disabled || pan || state.isDisableAnnotating}
        />,
        target,
      )}
    </>
  )
}
