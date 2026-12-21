import type { Draft } from 'fragmentarium/ui/image-annotation/AnnotationWorkspace'
import type { CropFrame } from 'fragmentarium/ui/image-annotation/annotation-tool/cropBudget'
import { useCallback, useState } from 'react'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import Annotation, {
  RawAnnotation,
  Geometry,
  AnnotationSet,
} from 'fragmentarium/domain/annotation'
import automaticAlignment from 'fragmentarium/ui/image-annotation/annotation-tool/automatic-alignment'
import initializeAnnotations from 'fragmentarium/ui/image-annotation/annotation-tool/initializeAnnotations'
import useAnnotationKeyboardShortcuts from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationKeyboardShortcuts'
import useAnnotationPersistence from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationPersistence'
import useAnnotationAccess from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationAccess'
import useAnnotationBoxes, {
  maximumAnnotations,
} from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationBoxes'
import { produce } from 'immer'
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
  size,
  initial,
  restored,
  invalidate,
  fragmentService,
}: {
  tokens: ReadonlyArray<ReadonlyArray<AnnotationToken>>
  size: CropFrame
  initial: AnnotationSet
  restored?: Draft
  invalidate: (error: Error) => void
  fragmentService: AnnotationFragmentService
}): FragmentAnnotationState {
  const [isAutomaticSelected, setIsAutomaticSelected] = useState(false)
  const [displayCards, setDisplayCards] = useState(false)
  const [selectedId, setSelectedId] = useState<string>()
  const [hovering, setHovering] = useState<Annotation | null>(null)
  const [annotation, setAnnotation] = useState<RawAnnotation>(
    restored?.selection ?? {},
  )
  const authorized = useAnnotationAccess()
  const {
    annotations,
    setAnnotations,
    appendAnnotations,
    limitMessage,
    savedAnnotations,
    setSavedAnnotations,
  } = useAnnotationBoxes(
    () => initializeAnnotations(initial.annotations, tokens),
    size,
    restored?.annotations,
  )
  const toggled = findAnnotationById(selectedId, annotations)
  const isChangeExistingMode = Boolean(toggled)
  const dirty = annotations !== savedAnnotations || Boolean(annotation.geometry)
  const atLimit = annotations.length >= maximumAnnotations

  const selectBox = (id?: string): void => {
    if (!authorized) return
    setSelectedId(id)
    setAnnotation({})
  }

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
    appendAnnotations,
    dirty,
    setAnnotations,
    setSavedAnnotations,
    reset,
  })

  const onChange = (updated: RawAnnotation): void => {
    if (!authorized) return
    if (updated.selection) {
      if (atLimit) return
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
    if (!authorized) return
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
      setSelectedId(undefined)
      appendAnnotations([created])
    }
  }

  const onClick = (selection = annotation): void => {
    if (!authorized) return
    if (isChangeExistingModeButtonPressed && selection === annotation) {
      return selectBox(hovering?.data.id)
    }
    if (isAutomaticSelected && selection.selection && selection.geometry) {
      handleSelection(toAutomaticAnnotation(selection))
    }
  }

  const applyBox = (geometry: Geometry): void => {
    if (!authorized) return
    if (toggled) {
      setAnnotations(
        annotations.map((box) =>
          box === toggled
            ? produce(box, (draft) => {
                draft.geometry = geometry
              })
            : box,
        ),
      )
    } else if (!atLimit) {
      const selection: RawAnnotation = {
        geometry,
        selection: {
          mode: 'EDITING',
          anchorX: geometry.x,
          anchorY: geometry.y,
        },
      }
      onChange(selection)
      if (isAutomaticSelected) onClick(selection)
    }
  }

  return {
    ...persistence,
    dirty,
    authorized,
    selectBox,
    applyBox,
    limitMessage,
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
