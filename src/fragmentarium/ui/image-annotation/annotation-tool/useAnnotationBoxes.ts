import { Dispatch, SetStateAction, useState } from 'react'
import Annotation from 'fragmentarium/domain/annotation'

export const maximumAnnotations = 4096

type Boxes = readonly Annotation[]
type BoxState = { annotations: Boxes; limitMessage?: string }

export default function useAnnotationBoxes(
  initialize: () => Boxes,
): BoxState & {
  setAnnotations: Dispatch<SetStateAction<Boxes>>
  appendAnnotations: (additions: Boxes) => void
} {
  const [state, setState] = useState<BoxState>(() => ({
    annotations: initialize(),
  }))
  const appendAnnotations = (additions: Boxes): void => {
    if (!additions.length) return
    setState(({ annotations }) => {
      const excess = annotations.length + additions.length - maximumAnnotations
      return excess > 0
        ? {
            annotations,
            limitMessage: `No boxes added. Remove at least ${excess} before trying again. Each photograph can have up to ${maximumAnnotations} boxes.`,
          }
        : { annotations: [...annotations, ...additions] }
    })
  }
  const setAnnotations: Dispatch<SetStateAction<Boxes>> = (update) => {
    setState(({ annotations }) => ({
      annotations: typeof update === 'function' ? update(annotations) : update,
    }))
  }
  return { ...state, setAnnotations, appendAnnotations }
}
