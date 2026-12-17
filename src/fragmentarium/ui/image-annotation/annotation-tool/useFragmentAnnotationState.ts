import { useCallback, useState } from 'react'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import Annotation, {
  RawAnnotation,
  AnnotationSet,
} from 'fragmentarium/domain/annotation'
import automaticAlignment from 'fragmentarium/ui/image-annotation/annotation-tool/automatic-alignment'
import initializeAnnotations from 'fragmentarium/ui/image-annotation/annotation-tool/initializeAnnotations'
import useAnnotationKeyboardShortcuts from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationKeyboardShortcuts'
import useAnnotationPersistence from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationPersistence'
import {
  createAnnotation,
  findAnnotationById,
  replaceAnnotation,
  toAutomaticAnnotation,
} from 'fragmentarium/ui/image-annotation/annotation-tool/annotationSelection'
import {
  AnnotationFragmentService,
  FragmentAnnotationState,
} from 'fragmentarium/ui/image-annotation/annotation-tool/fragmentAnnotationStateTypes'

export default function useFragmentAnnotationState({
  tokens,
  initial,
  invalidate,
  fragmentService,
}: {
  tokens: ReadonlyArray<ReadonlyArray<AnnotationToken>>
  initial: AnnotationSet
  invalidate: (error: Error) => void
  fragmentService: AnnotationFragmentService
}): FragmentAnnotationState {
  const [isAutomaticSelected, setIsAutomaticSelected] = useState(false)
  const [displayCards, setDisplayCards] = useState(false)
  const [selectedId, setSelectedId] = useState<string>()
  const [hovering, setHovering] = useState<Annotation | null>(null)
  const [annotation, setAnnotation] = useState<RawAnnotation>({})
  const [annotations, setAnnotations] = useState<readonly Annotation[]>(() =>
    initializeAnnotations(initial.annotations, tokens),
  )
  const [savedAnnotations, setSavedAnnotations] = useState(annotations)
  const toggled = findAnnotationById(selectedId, annotations)
  const isChangeExistingMode = Boolean(toggled)

  const reset = useCallback((): void => {
    setSelectedId(undefined)
    setIsAutomaticSelected(false)
    setAnnotation({})
  }, [])

  const { isChangeExistingModeButtonPressed, isDisableAnnotating } =
    useAnnotationKeyboardShortcuts({ reset })

  const persistence = useAnnotationPersistence({
    fragmentService,
    initial,
    invalidate,
    annotations,
    setAnnotations,
    setSavedAnnotations,
    reset,
  })

  const onChange = (updated: RawAnnotation): void => {
    if (isChangeExistingMode && updated.selection && !hovering) {
      setSelectedId(undefined)
    }
    setAnnotation(updated)
  }

  const selectExisting = (
    selected: Annotation,
    data: NonNullable<RawAnnotation['data']>,
  ): void => {
    const replaced = replaceAnnotation(annotations, selected, data)
    setAnnotation({})
    setAnnotations(
      isAutomaticSelected && isChangeExistingMode
        ? automaticAlignment(tokens, replaced.annotation, replaced.annotations)
        : replaced.annotations,
    )
    setSelectedId(undefined)
  }

  const handleSelection = (selection: RawAnnotation | Annotation): void => {
    const { geometry, data } = selection
    if (!data) {
      return
    }
    const selected = findAnnotationById(data.id, annotations)
    if (selected) {
      return selectExisting(selected, data)
    }
    const created = geometry ? createAnnotation(geometry, data) : null
    if (created) {
      setAnnotation({})
      setAnnotations([...annotations, created])
    }
  }

  const onClick = (selection = annotation): void => {
    if (isChangeExistingModeButtonPressed) {
      setSelectedId(hovering?.data.id)
    }
    if (isAutomaticSelected && selection.selection && selection.geometry) {
      handleSelection(toAutomaticAnnotation(selection))
    }
  }

  return {
    ...persistence,
    dirty: annotations !== savedAnnotations || Boolean(annotation.geometry),
    annotation,
    annotations,
    displayCards,
    handleSelection,
    hovering,
    isAutomaticSelected,
    isChangeExistingMode,
    isDisableAnnotating,
    onChange,
    onClick,
    setHovering,
    toggleAutomaticSelection: (): void =>
      setIsAutomaticSelected(!isAutomaticSelected),
    toggleDisplayCards: (): void => setDisplayCards(!displayCards),
    toggled,
    tokens,
  }
}
