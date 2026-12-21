import { useLayoutEffect, useRef, useState } from 'react'
import Annotation, {
  AnnotationBinding,
  AnnotationSet,
} from 'fragmentarium/domain/annotation'
import { ApiError } from 'http/ApiClient'
import { invalidatesPhoto } from 'fragmentarium/ui/image-annotation/useAnnotationStage'
import { maximumAnnotations } from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationBoxes'
import useAnnotationAccess from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationAccess'
import { AnnotationFragmentService } from 'fragmentarium/ui/image-annotation/annotation-tool/fragmentAnnotationStateTypes'

interface SessionOptions {
  fragmentService: AnnotationFragmentService
  initial: AnnotationSet
  annotations: readonly Annotation[]
  appendAnnotations: (additions: readonly Annotation[]) => void
  invalidate: (error: Error) => void
}

function useAccessLifecycle(setGenerating: (generating: boolean) => void) {
  const active = useRef(true)
  const generation = useRef<AbortController>()
  const authorized = useAnnotationAccess()
  const accessVersion = useRef(0)

  useLayoutEffect(() => {
    if (!authorized) {
      accessVersion.current++
      generation.current?.abort()
      setGenerating(false)
    }
  }, [authorized, setGenerating])

  useLayoutEffect(() => {
    active.current = true
    return () => {
      active.current = false
      generation.current?.abort()
    }
  }, [])

  function beginGeneration() {
    generation.current?.abort()
    generation.current = new AbortController()
    setGenerating(true)
    return generation.current.signal
  }

  const cancelGeneration = (): void => {
    generation.current?.abort()
    setGenerating(false)
  }
  const canWrite = () => authorized && active.current

  return {
    active,
    generation,
    authorized,
    accessVersion,
    beginGeneration,
    cancelGeneration,
    canWrite,
  }
}

function verifyGenerated(
  generated: AnnotationSet,
  annotationRevision: number,
  textRevision: string,
): void {
  if (
    generated.annotationRevision !== annotationRevision ||
    generated.textRevision !== textRevision
  )
    throw new ApiError('Annotations changed during generation.', {}, 409)
}

export default function useAnnotationSession(
  {
    fragmentService,
    initial,
    annotations,
    appendAnnotations,
    invalidate,
  }: SessionOptions,
  pending: number,
) {
  const { fragmentNumber, mediaId, revision } = initial
  const binding: AnnotationBinding = { fragmentNumber, mediaId, revision }
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const version = useRef(initial.annotationRevision)
  const {
    active,
    generation,
    authorized,
    accessVersion,
    beginGeneration,
    cancelGeneration,
    canWrite,
  } = useAccessLifecycle(setGenerating)
  const fail = (reason: Error): void => {
    if (!active.current) return
    if (invalidatesPhoto(reason)) {
      active.current = false
      generation.current?.abort()
      invalidate(reason)
    }
    setError(reason)
  }

  const canGenerate = () =>
    canWrite() && !pending && annotations.length < maximumAnnotations
  const generateAnnotations = async (): Promise<void> => {
    if (!canGenerate()) return
    const signal = beginGeneration()
    setError(null)
    try {
      const generated = await fragmentService.generateAnnotations(
        binding,
        signal,
      )
      if (signal.aborted) return
      verifyGenerated(generated, version.current, initial.textRevision)
      appendAnnotations(generated.annotations)
    } catch (reason) {
      if (!signal.aborted) fail(reason as Error)
    } finally {
      if (!signal.aborted) setGenerating(false)
    }
  }

  return {
    active,
    accessVersion,
    authorized,
    binding,
    version,
    error,
    setError,
    fail,
    generating,
    cancelGeneration,
    generateAnnotations,
    canWrite,
  }
}
