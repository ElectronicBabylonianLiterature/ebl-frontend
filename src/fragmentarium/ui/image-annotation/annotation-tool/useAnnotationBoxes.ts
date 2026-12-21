import {
  CropFrame,
  cropWarning,
} from 'fragmentarium/ui/image-annotation/annotation-tool/cropBudget'
import { Dispatch, SetStateAction, useState } from 'react'
import Annotation from 'fragmentarium/domain/annotation'

export const maximumAnnotations = 4096

type Boxes = readonly Annotation[]
type BoxState = { annotations: Boxes; limitMessage?: string }

export default function useAnnotationBoxes(
  initialize: () => Boxes,
  size: CropFrame,
  restored?: Boxes,
): BoxState & {
  savedAnnotations: Boxes
  setSavedAnnotations: Dispatch<SetStateAction<Boxes>>
  setAnnotations: Dispatch<SetStateAction<Boxes>>
  appendAnnotations: (additions: Boxes) => void
} {
  const [savedAnnotations, setSavedAnnotations] = useState(initialize)
  const [state, setState] = useState<BoxState>(() => ({
    annotations: restored ?? savedAnnotations,
  }))
  function checked(annotations: Boxes, next: Boxes): BoxState {
    const warning = cropWarning(size, savedAnnotations, next)
    return warning
      ? { annotations, limitMessage: `Change not applied. ${warning}` }
      : { annotations: next }
  }
  const appendAnnotations = (additions: Boxes): void => {
    if (!additions.length) return
    setState(({ annotations }) => {
      const excess = annotations.length + additions.length - maximumAnnotations
      return excess > 0
        ? {
            annotations,
            limitMessage: `No boxes added. Remove at least ${excess} before trying again. Each photograph can have up to ${maximumAnnotations} boxes.`,
          }
        : checked(annotations, [...annotations, ...additions])
    })
  }
  const setAnnotations: Dispatch<SetStateAction<Boxes>> = (update) => {
    setState(({ annotations }) =>
      checked(
        annotations,
        typeof update === 'function' ? update(annotations) : update,
      ),
    )
  }
  return {
    ...state,
    savedAnnotations,
    setSavedAnnotations,
    setAnnotations,
    appendAnnotations,
  }
}
