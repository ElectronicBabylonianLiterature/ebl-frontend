import { renderHook, RenderHookResult } from '@testing-library/react'
import AnnotationSession from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSession.testSupport'
import Annotation from 'fragmentarium/domain/annotation'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import useFragmentAnnotationState from 'fragmentarium/ui/image-annotation/annotation-tool/useFragmentAnnotationState'
import {
  AnnotationFragmentService,
  FragmentAnnotationState,
} from 'fragmentarium/ui/image-annotation/annotation-tool/fragmentAnnotationStateTypes'
import { annotations as existingAnnotations } from 'test-support/test-annotation'

export const largeGeometry = {
  x: 1,
  y: 1,
  width: 2,
  height: 2,
  type: 'RECTANGLE',
}
export const tinyGeometry = {
  x: 1,
  y: 1,
  width: 0.1,
  height: 0.1,
  type: 'RECTANGLE',
}

export const initial = {
  fragmentNumber: 'K.1',
  mediaId: 'photo',
  revision: 'one',
  textRevision: 'a'.repeat(64),
  annotationRevision: 0,
  annotations: existingAnnotations,
}
export const invalidate = jest.fn()
const tokens = [[AnnotationToken.blank()]]

export const fragmentService: jest.Mocked<AnnotationFragmentService> = {
  updateAnnotations: jest.fn(),
  generateAnnotations: jest.fn(),
}

export function setUp(
  initialAnnotations: readonly Annotation[] = existingAnnotations,
  size = { width: 1000, height: 1000 },
): RenderHookResult<FragmentAnnotationState, unknown> {
  return renderHook(
    () =>
      useFragmentAnnotationState({
        size,
        tokens,
        initial: { ...initial, annotations: initialAnnotations },
        invalidate,
        fragmentService,
      }),
    { wrapper: AnnotationSession },
  )
}

export function resetAnnotationState(): void {
  jest.clearAllMocks()
  fragmentService.updateAnnotations.mockImplementation(async (set) => ({
    ...set,
    annotationRevision: set.annotationRevision + 1,
  }))
  fragmentService.generateAnnotations.mockResolvedValue({
    ...initial,
    annotations: [],
  })
}
