import { cropWarning } from 'fragmentarium/ui/image-annotation/annotation-tool/cropBudget'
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

it('keeps the saved selection clean when detection adds no boxes', async (): Promise<void> => {
  const { result } = setUp([box('saved')])
  act(() => result.current.selectBox('saved'))
  const saved = result.current.annotations

  await act(async () => result.current.generateAnnotations())

  expect(fragmentService.generateAnnotations).toHaveBeenCalledTimes(1)
  expect(result.current.error).toBeNull()
  expect(result.current.annotations).toBe(saved)
  expect(result.current.toggled).toBe(saved[0])
  expect(result.current.dirty).toBe(false)
  expect(result.current.limitMessage).toBeUndefined()
})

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

it('rejects a 4 MP manual crop and oversized predictions without losing earlier edits', async () => {
  const { result } = setUp([], { width: 10000, height: 10000 })
  const huge = new Annotation(
    { ...largeGeometry, width: 20, height: 20 },
    box('big').data,
  )
  act(() => result.current.handleSelection(box('ok')))
  const draft = result.current.annotations
  act(() => result.current.handleSelection(huge))
  expect(result.current.annotations).toBe(draft)
  expect(result.current.limitMessage).toContain('Box 2 exceeds 2.5 MP')
  fragmentService.generateAnnotations.mockResolvedValueOnce({
    ...initial,
    annotations: [box('valid'), huge],
  })
  await act(async () => result.current.generateAnnotations())
  expect(result.current.annotations).toBe(draft)
  expect(result.current.limitMessage).toContain('Box 3 exceeds 2.5 MP')
})

it('counts only changed rectangles and resets the 32 MP allowance after save', async () => {
  const { result } = setUp([], { width: 10000, height: 10000 })
  const predictions = boxes(33).map(
    (a) => new Annotation({ ...largeGeometry, width: 10, height: 10 }, a.data),
  )
  fragmentService.generateAnnotations.mockResolvedValueOnce({
    ...initial,
    annotations: predictions.slice(0, 32),
  })
  await act(async () => result.current.generateAnnotations())
  act(() => result.current.handleSelection(predictions[32]))
  expect(result.current.annotations).toHaveLength(32)
  expect(result.current.limitMessage).toContain('32 MP')
  await act(async () => result.current.saveCurrentAnnotations())
  act(() => result.current.handleSelection(predictions[32]))
  expect(result.current.annotations).toHaveLength(33)
  expect(result.current.limitMessage).toBeUndefined()
})

it('rounds both 1.5 and 2.5 to pixel 2 when measuring a changed box', () => {
  const saved = box('edited')
  const edited = new Annotation(
    { ...saved.geometry, x: 1.5, width: 1 },
    saved.data,
  )
  const frame = { width: 100, height: 100 }
  expect(cropWarning(frame, [saved], [edited])).toContain('at least one')
})

it('counts distinct native tiles and half-open edges, including round-to-even ties', () => {
  const frame = { width: 20480, height: 20480, tileSize: 512 }
  const spread = boxes(611).map(
    (a, i) =>
      new Annotation(
        {
          ...largeGeometry,
          x: (i % 40) * 2.5,
          y: Math.floor(i / 40) * 2.5,
          width: 0.5,
          height: 0.5,
        },
        a.data,
      ),
  )
  expect(cropWarning(frame, [], spread)).toContain('tiles')
  expect(
    cropWarning(frame, [], [...spread.slice(0, 610), spread[0]]),
  ).toBeUndefined()
  const half = new Annotation(
    { ...largeGeometry, x: 0, width: 0.5 },
    box('tiny').data,
  )
  expect(cropWarning({ width: 100, height: 100 }, [], [half])).toContain(
    'at least one',
  )
})
