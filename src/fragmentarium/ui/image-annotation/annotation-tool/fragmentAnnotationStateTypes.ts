import { Dispatch, SetStateAction } from 'react'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import Annotation, {
  Geometry,
  RawAnnotation,
} from 'fragmentarium/domain/annotation'
import FragmentService from 'fragmentarium/application/FragmentService'

export type AnnotationFragmentService = Pick<
  FragmentService,
  'updateAnnotations' | 'generateAnnotations'
>

export type AnnotationPersistence = {
  annotationRevision: number
  cancelGeneration: () => void
  deleteAllAnnotations: () => void
  error: Error | null
  generateAnnotations: () => void
  isDeleting: boolean
  isGenerateAnnotationsLoading: boolean
  isSaving: boolean
  isWriting: boolean
  onDelete: (annotation: Annotation) => Promise<void>
  saveCurrentAnnotations: () => void
}

export type FragmentAnnotationState = AnnotationPersistence & {
  authorized: boolean
  limitMessage?: string
  selectBox: (id?: string) => void
  applyBox: (geometry: Geometry) => void
  dirty: boolean
  annotation: RawAnnotation
  annotations: readonly Annotation[]
  displayCards: boolean
  handleSelection: (annotation: RawAnnotation | Annotation) => void
  hovering: Annotation | null
  isAutomaticSelected: boolean
  isChangeExistingMode: boolean
  isDisableAnnotating: boolean
  onChange: (annotation: RawAnnotation) => void
  onClick: (selection?: RawAnnotation) => void
  setHovering: Dispatch<SetStateAction<Annotation | null>>
  toggleAutomaticSelection: () => void
  toggleDisplayCards: () => void
  toggled: Annotation | null
  tokens: ReadonlyArray<ReadonlyArray<AnnotationToken>>
}
