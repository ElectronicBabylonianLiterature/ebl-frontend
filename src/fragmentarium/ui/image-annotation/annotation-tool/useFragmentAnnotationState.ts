import type { Draft } from 'fragmentarium/ui/image-annotation/AnnotationWorkspace'
import type { CropFrame } from 'fragmentarium/ui/image-annotation/annotation-tool/cropBudget'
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

type Boxes = ReturnType<typeof useAnnotationBoxes>

function selectionHandler({
  authorized,
  boxes: { annotations, setAnnotations, appendAnnotations },
  tokens,
  align,
  clearSelection,
}: {
  boxes: Boxes
  authorized: boolean
  tokens: FragmentAnnotationState['tokens']
  align: boolean
  clearSelection: () => void
}): FragmentAnnotationState['handleSelection'] {
  const selectExisting = (
    selected: Annotation,
    data: NonNullable<RawAnnotation['data']>,
  ): void => {
    const replaced = replaceAnnotation(annotations, selected, data)
    clearSelection()
    setAnnotations(
      align
        ? automaticAlignment(tokens, replaced.annotation, replaced.annotations)
        : replaced.annotations,
    )
  }

  return (selection): void => {
    const { geometry, data } = selection
    if (!authorized || !data) return
    const selected = findAnnotationById(data.id, annotations)
    if (selected) {
      return selectExisting(selected, data)
    }
    const created = geometry ? createAnnotation(geometry, data) : null
    if (created) {
      clearSelection()
      appendAnnotations([created])
    }
  }
}

function boxHandler({
  authorized,
  toggled,
  boxes: { annotations, setAnnotations },
  isAutomaticSelected,
  onChange,
  onClick,
}: Pick<
  FragmentAnnotationState,
  'authorized' | 'toggled' | 'isAutomaticSelected' | 'onChange' | 'onClick'
> & {
  boxes: Boxes
}): FragmentAnnotationState['applyBox'] {
  return (geometry): void => {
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
    } else if (annotations.length < maximumAnnotations) {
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
}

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
  const boxes = useAnnotationBoxes(
    () => initializeAnnotations(initial.annotations, tokens),
    size,
    restored?.annotations,
  )
  const { annotations, limitMessage, savedAnnotations } = boxes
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
    ...boxes,
    dirty,
    reset,
  })

  const onChange = (updated: RawAnnotation): void => {
    if (!authorized || (updated.selection && atLimit)) return
    if (updated.selection) setSelectedId(undefined)
    setAnnotation(updated)
  }

  const handleSelection = selectionHandler({
    authorized,
    boxes,
    tokens,
    align: isAutomaticSelected && isChangeExistingMode,
    clearSelection: selectBox,
  })

  const onClick = (selection = annotation): void => {
    if (!authorized) return
    if (isChangeExistingModeButtonPressed && selection === annotation) {
      return selectBox(hovering?.data.id)
    }
    if (isAutomaticSelected && selection.selection && selection.geometry) {
      handleSelection(toAutomaticAnnotation(selection))
    }
  }

  const applyBox = boxHandler({
    authorized,
    toggled,
    boxes,
    isAutomaticSelected,
    onChange,
    onClick,
  })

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
