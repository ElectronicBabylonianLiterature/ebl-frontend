import {
  Dispatch,
  SetStateAction,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import Annotation, {
  AnnotationBinding,
  AnnotationSet,
} from 'fragmentarium/domain/annotation'
import SerialQueue from 'common/utils/SerialQueue'
import { ApiError } from 'http/ApiClient'
import { invalidatesPhoto } from '../useAnnotationStage'
import {
  AnnotationFragmentService,
  AnnotationPersistence,
} from './fragmentAnnotationStateTypes'

export default function useAnnotationPersistence({
  fragmentService,
  initial,
  annotations,
  setAnnotations,
  setSavedAnnotations,
  reset,
  invalidate,
}: {
  fragmentService: AnnotationFragmentService
  initial: AnnotationSet
  annotations: readonly Annotation[]
  setAnnotations: Dispatch<SetStateAction<readonly Annotation[]>>
  setSavedAnnotations: (annotations: readonly Annotation[]) => void
  reset: () => void
  invalidate: (error: Error) => void
}): AnnotationPersistence {
  const { fragmentNumber, mediaId, revision } = initial
  const binding: AnnotationBinding = { fragmentNumber, mediaId, revision }
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [pending, setPending] = useState(0)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const queue = useRef(new SerialQueue())
  const version = useRef(initial.annotationRevision)
  const active = useRef(true)
  const generation = useRef<AbortController>()

  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
      generation.current?.abort()
    }
  }, [])
  const cancelGeneration = (): void => {
    generation.current?.abort()
    setGenerating(false)
  }
  const fail = (reason: Error): void => {
    if (!active.current) return
    if (invalidatesPhoto(reason)) {
      active.current = false
      generation.current?.abort()
      invalidate(reason)
    }
    setError(reason)
  }

  const saveAnnotations = (
    updated: readonly Annotation[],
  ): Promise<boolean> => {
    cancelGeneration()
    setError(null)
    setPending((count) => count + 1)
    return queue.current
      .enqueue(async () => {
        if (!active.current) return false
        try {
          const saved = await fragmentService.updateAnnotations({
            ...binding,
            textRevision: initial.textRevision,
            annotationRevision: version.current,
            annotations: updated,
          })
          if (!active.current) return false
          version.current = saved.annotationRevision
          setSavedAnnotations(updated)
          // Keep edits made while a save was in flight. A failed deletion
          // never removes the user's local annotations.
          if (updated !== annotations)
            setAnnotations((current) =>
              current === annotations ? updated : current,
            )
          setError(null)
          return true
        } catch (reason) {
          fail(reason as Error)
          return false
        }
      })
      .finally(() => setPending((count) => count - 1))
  }
  const generateAnnotations = async (): Promise<void> => {
    if (!active.current || pending) return
    generation.current?.abort()
    const controller = new AbortController()
    generation.current = controller
    setGenerating(true)
    setError(null)
    try {
      const generated = await fragmentService.generateAnnotations(
        binding,
        controller.signal,
      )
      if (controller.signal.aborted) return
      if (
        generated.annotationRevision !== version.current ||
        generated.textRevision !== initial.textRevision
      )
        throw new ApiError('Annotations changed during generation.', {}, 409)
      setAnnotations((current) => [...current, ...generated.annotations])
    } catch (reason) {
      if (!controller.signal.aborted) fail(reason as Error)
    } finally {
      if (!controller.signal.aborted) setGenerating(false)
    }
  }
  return {
    error,
    isDeleting,
    isSaving,
    isWriting: pending > 0,
    annotationRevision: version.current,
    isGenerateAnnotationsLoading: generating,
    cancelGeneration,
    generateAnnotations,
    onDelete: async (annotation: Annotation): Promise<void> => {
      await saveAnnotations(
        annotations.filter((other) => annotation.data.id !== other.data.id),
      )
    },
    saveCurrentAnnotations: () => {
      setIsSaving(true)
      saveAnnotations(annotations).finally(() => setIsSaving(false))
    },
    deleteAllAnnotations: () => {
      if (window.confirm('Delete all annotations on this photograph?')) {
        setIsDeleting(true)
        saveAnnotations([])
          .then((saved) => saved && reset())
          .finally(() => setIsDeleting(false))
      }
    },
  }
}
