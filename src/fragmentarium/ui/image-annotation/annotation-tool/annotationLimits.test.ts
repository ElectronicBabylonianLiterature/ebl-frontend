import { act } from '@testing-library/react'
import Annotation from 'fragmentarium/domain/annotation'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import {
  fragmentService,
  initial,
  largeGeometry,
  resetAnnotationState,
  setUp,
} from 'fragmentarium/ui/image-annotation/annotation-tool/useFragmentAnnotationState.testSupport'

function box(id: string): Annotation {
  const { type, value, path } = AnnotationToken.blank()
  return new Annotation(largeGeometry, { id, type, value, path, signName: '' })
}

function boxes(count: number): Annotation[] {
  return Array.from({ length: count }, (_, index) => box(String(index)))
}

beforeEach(resetAnnotationState)

it('rejects a whole oversized prediction batch, preserving edits and allowing another attempt', async () => {
  const { result } = setUp(boxes(4094))
  act(() => result.current.handleSelection(box('manual')))
  const draft = result.current.annotations
  fragmentService.generateAnnotations
    .mockResolvedValueOnce({
      ...initial,
      annotations: [box('first'), box('second'), box('third')],
    })
    .mockResolvedValueOnce({ ...initial, annotations: [box('fourth')] })
  await act(async () => result.current.generateAnnotations())
  expect(result.current.annotations).toBe(draft)
  expect(result.current.limitMessage).toContain('Remove at least 2')
  expect(result.current.dirty).toBe(true)
  await act(async () => result.current.generateAnnotations())
  expect(result.current.annotations).toHaveLength(4096)
  expect(result.current.limitMessage).toBeUndefined()
  await act(async () => result.current.generateAnnotations())
  expect(fragmentService.generateAnnotations).toHaveBeenCalledTimes(2)
  await act(async () => result.current.saveCurrentAnnotations())
  expect(
    fragmentService.updateAnnotations.mock.calls[0][0].annotations,
  ).toHaveLength(4096)
})

it('counts manual readings and automatic boxes while allowing geometry updates at the limit', () => {
  const { result } = setUp(boxes(4095))
  act(() => result.current.toggleAutomaticSelection())
  act(() => result.current.applyBox(largeGeometry))
  expect(result.current.annotations).toHaveLength(4096)
  act(() =>
    result.current.onChange({
      geometry: largeGeometry,
      selection: { mode: 'EDITING', anchorX: 1, anchorY: 1 },
    }),
  )
  expect(result.current.annotation).toEqual({})
  act(() => result.current.handleSelection(box('extra')))
  expect(result.current.annotations).toHaveLength(4096)
  expect(result.current.limitMessage).toContain('4096')
  act(() => result.current.applyBox(largeGeometry))
  expect(result.current.annotation).toEqual({})
  act(() => result.current.selectBox('0'))
  act(() => result.current.applyBox({ ...largeGeometry, x: 25 }))
  expect(result.current.toggled?.geometry.x).toBe(25)
  expect(result.current.annotations).toHaveLength(4096)
})

it('recovers locally from a previously oversized set and sends only a legal set', async () => {
  const { result } = setUp(boxes(4098))
  await act(async () => result.current.saveCurrentAnnotations())
  expect(result.current.error?.message).toContain('4096')
  await act(async () => result.current.onDelete(result.current.annotations[0]))
  await act(async () => result.current.onDelete(result.current.annotations[0]))
  expect(result.current.annotations).toHaveLength(4096)
  expect(fragmentService.updateAnnotations).not.toHaveBeenCalled()
  await act(async () => result.current.saveCurrentAnnotations())
  expect(fragmentService.updateAnnotations).toHaveBeenCalledTimes(1)
  expect(result.current.dirty).toBe(false)
})

it('does not silently save other edits on single deletion', async () => {
  const { result } = setUp([box('saved')])
  act(() => result.current.handleSelection(box('new')))
  await act(async () => result.current.onDelete(result.current.annotations[0]))
  expect(result.current.annotations).toHaveLength(1)
  expect(result.current.dirty).toBe(true)
  expect(fragmentService.updateAnnotations).not.toHaveBeenCalled()
})
