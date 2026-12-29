import { Dispatch, SetStateAction, useRef, useState } from 'react'
import Annotation, { AnnotationSet } from 'fragmentarium/domain/annotation'
import SerialQueue from 'common/utils/SerialQueue'
import { maximumAnnotations } from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationBoxes'
import useAnnotationSession from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationSession'
import {
  AnnotationFragmentService,
  AnnotationPersistence,
} from 'fragmentarium/ui/image-annotation/annotation-tool/fragmentAnnotationStateTypes'

interface PersistenceOptions {
  fragmentService: AnnotationFragmentService
  initial: AnnotationSet
  annotations: readonly Annotation[]
  appendAnnotations: (additions: readonly Annotation[]) => void
  dirty: boolean
  setAnnotations: Dispatch<SetStateAction<readonly Annotation[]>>
  setSavedAnnotations: (annotations: readonly Annotation[]) => void
  reset: () => void
  invalidate: (error: Error) => void
}

type Session = ReturnType<typeof useAnnotationSession>

async function writeAnnotations(
  {
    fragmentService,
    initial,
    setSavedAnnotations,
    setAnnotations,
    annotations,
  }: PersistenceOptions,
  { active, accessVersion, binding, version, setError, fail }: Session,
  updated: readonly Annotation[],
  access: number,
): Promise<boolean> {
  if (!active.current || access !== accessVersion.current) return false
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
    if (updated !== annotations)
      setAnnotations((current) => (current === annotations ? updated : current))
    setError(null)
    return true
  } catch (reason) {
    fail(reason as Error)
    return false
  }
}

function useAnnotationWriter(
  options: PersistenceOptions,
  session: Session,
  setPending: Dispatch<SetStateAction<number>>,
) {
  const queue = useRef(new SerialQueue())
  const { accessVersion, cancelGeneration, canWrite, setError } = session
  return (updated: readonly Annotation[]): Promise<boolean> => {
    if (!canWrite()) return Promise.resolve(false)
    if (updated.length > maximumAnnotations) {
      setError(
        new Error(
          `Reduce the selection to ${maximumAnnotations} boxes before saving.`,
        ),
      )
      return Promise.resolve(false)
    }
    const access = accessVersion.current
    cancelGeneration()
    setError(null)
    setPending((count) => count + 1)
    return queue.current
      .enqueue(() => writeAnnotations(options, session, updated, access))
      .finally(() => setPending((count) => count - 1))
  }
}

export default function useAnnotationPersistence(
  options: PersistenceOptions,
): AnnotationPersistence {
  const { annotations, dirty, setAnnotations, reset } = options
  const [isSaving, setIsSaving] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [pending, setPending] = useState(0)

  const session = useAnnotationSession(options, pending)
  const {
    error,
    version,
    generating,
    cancelGeneration,
    generateAnnotations,
    canWrite,
    setError,
    authorized,
  } = session
  const saveAnnotations = useAnnotationWriter(options, session, setPending)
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
      if (!canWrite()) return
      const remaining = annotations.filter(
        (other) => annotation.data.id !== other.data.id,
      )
      if (remaining.length === annotations.length) return
      if (dirty || annotations.length > maximumAnnotations) {
        cancelGeneration()
        setAnnotations(remaining)
        setError(null)
      } else {
        await saveAnnotations(remaining)
      }
    },
    saveCurrentAnnotations: () => {
      setIsSaving(true)
      saveAnnotations(annotations).finally(() => setIsSaving(false))
    },
    deleteAllAnnotations: () => {
      if (
        authorized &&
        window.confirm('Delete all annotations on this photograph?')
      ) {
        setIsDeleting(true)
        saveAnnotations([])
          .then((saved) => saved && reset())
          .finally(() => setIsDeleting(false))
      }
    },
  }
}
