import { annotationSession } from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSession.testSupport'
import { act } from '@testing-library/react'
import {
  AnnotationTokenType,
  RawAnnotation,
} from 'fragmentarium/domain/annotation'
import {
  fragmentService,
  initial,
  largeGeometry,
  resetAnnotationState,
  setUp,
  tinyGeometry,
} from 'fragmentarium/ui/image-annotation/annotation-tool/useFragmentAnnotationState.testSupport'
import { annotations as existingAnnotations } from 'test-support/test-annotation'

const signData = {
  value: 'kur',
  type: AnnotationTokenType.HasSign,
  path: [1],
  signName: 'KUR',
}

beforeEach(resetAnnotationState)

it('toggling automatic selection flips it back and forth', () => {
  const { result } = setUp()

  act(() => result.current.toggleAutomaticSelection())
  expect(result.current.isAutomaticSelected).toBe(true)

  act(() => result.current.toggleAutomaticSelection())
  expect(result.current.isAutomaticSelected).toBe(false)
})

it('toggling the cards flips them back and forth', () => {
  const { result } = setUp()

  act(() => result.current.toggleDisplayCards())
  expect(result.current.displayCards).toBe(true)

  act(() => result.current.toggleDisplayCards())
  expect(result.current.displayCards).toBe(false)
})

it('adds an annotation for an unknown id with a large enough box', () => {
  const { result } = setUp([])

  act(() =>
    result.current.handleSelection({
      geometry: largeGeometry,
      data: signData,
    } as RawAnnotation),
  )

  expect(result.current.annotations).toHaveLength(1)
  expect(result.current.annotation).toEqual({})
})

it('ignores a box that is too small to annotate', () => {
  const { result } = setUp([])

  act(() =>
    result.current.handleSelection({
      geometry: tinyGeometry,
      data: signData,
    } as RawAnnotation),
  )

  expect(result.current.annotations).toHaveLength(0)
})

it('ignores a selection that carries no data', () => {
  const { result } = setUp([])

  act(() =>
    result.current.handleSelection({
      geometry: largeGeometry,
    } as RawAnnotation),
  )

  expect(result.current.annotations).toHaveLength(0)
})

it('ignores an unknown id with no geometry', () => {
  const { result } = setUp([])

  act(() =>
    result.current.handleSelection({
      data: { id: 'missing', value: 'kur' },
    } as RawAnnotation),
  )

  expect(result.current.annotations).toHaveLength(0)
})

it('replaces an annotation that is selected by its id', () => {
  const { result } = setUp()
  const existing = existingAnnotations[0]

  act(() =>
    result.current.handleSelection({
      data: { ...existing.data, value: 'renamed' },
    } as RawAnnotation),
  )

  expect(result.current.annotations).toHaveLength(1)
  expect(result.current.annotations[0].data.value).toBe('renamed')
  expect(result.current.isChangeExistingMode).toBe(false)
})

it('leaves change-existing mode when a new selection is drawn', () => {
  const { result } = setUp()

  act(() =>
    result.current.onChange({
      selection: { mode: 'SELECTING' },
    } as RawAnnotation),
  )

  expect(result.current.isChangeExistingMode).toBe(false)
  expect(result.current.toggled).toBeNull()
})

it('deleting an annotation saves what is left', async () => {
  const { result } = setUp()

  await act(() => result.current.onDelete(existingAnnotations[0]))

  expect(result.current.annotations).toHaveLength(0)
  expect(fragmentService.updateAnnotations).toHaveBeenCalledWith({
    ...initial,
    annotations: [],
  })
})

it('surfaces a failure to save', async () => {
  const error = new Error('save failed')
  fragmentService.updateAnnotations.mockRejectedValueOnce(error)
  const { result } = setUp()

  await act(() => result.current.onDelete(existingAnnotations[0]))

  expect(result.current.error).toBe(error)
})

it('saving the current annotations clears the saving flag', async () => {
  const { result } = setUp()

  await act(async () => result.current.saveCurrentAnnotations())

  expect(fragmentService.updateAnnotations).toHaveBeenCalledWith({
    ...initial,
    annotations: result.current.annotations,
  })
  expect(result.current.isSaving).toBe(false)
})

it('generating annotations appends them', async () => {
  const generated = existingAnnotations
  fragmentService.generateAnnotations.mockResolvedValueOnce({
    ...initial,
    annotations: generated,
  })
  const { result } = setUp([], { width: 6000, height: 4000 })

  await act(async () => result.current.generateAnnotations())

  expect(result.current.annotations).toEqual(generated)
  expect(result.current.isGenerateAnnotationsLoading).toBe(false)
})

it('surfaces a failure to generate annotations', async () => {
  const error = new Error('generation failed')
  fragmentService.generateAnnotations.mockRejectedValueOnce(error)
  const { result } = setUp([])

  await act(async () => result.current.generateAnnotations())

  expect(result.current.error).toBe(error)
})

describe('deleting everything', () => {
  it('saves an empty list once confirmed', async () => {
    window.confirm = jest.fn().mockReturnValue(true)
    const { result } = setUp()

    await act(async () => result.current.deleteAllAnnotations())

    expect(fragmentService.updateAnnotations).toHaveBeenCalledWith({
      ...initial,
      annotations: [],
    })
    expect(result.current.isDeleting).toBe(false)
  })

  it('does nothing when the confirmation is declined', async () => {
    window.confirm = jest.fn().mockReturnValue(false)
    const { result } = setUp()

    await act(async () => result.current.deleteAllAnnotations())

    expect(fragmentService.updateAnnotations).not.toHaveBeenCalled()
  })
})

it('blocks edits, deletion and save when annotation permission is revoked', async () => {
  const { result, rerender } = setUp()
  const original = result.current.annotations
  act(() => result.current.toggleAutomaticSelection())
  const permission = jest
    .spyOn(annotationSession, 'isAllowedToAnnotateFragments')
    .mockReturnValue(false)
  try {
    rerender()
    expect(result.current.authorized).toBe(false)
    const selection: RawAnnotation = {
      selection: { mode: 'EDITING', anchorX: 1, anchorY: 1 },
      geometry: largeGeometry,
    }
    act(() => {
      result.current.selectBox(original[0].data.id)
      result.current.onChange(selection)
      result.current.onClick(selection)
      result.current.applyBox(largeGeometry)
      result.current.handleSelection(original[0])
    })
    await act(() => result.current.onDelete(original[0]))
    await act(async () => result.current.saveCurrentAnnotations())
    expect(result.current.toggled).toBeNull()
    expect(result.current.annotation).toEqual({})
    expect(result.current.annotations).toBe(original)
    expect(fragmentService.updateAnnotations).not.toHaveBeenCalled()
  } finally {
    permission.mockRestore()
  }
})

it('waits for completed geometry before adding an automatic box', () => {
  const { result } = setUp([])
  act(() => result.current.onClick())
  act(() => result.current.toggleAutomaticSelection())
  act(() => result.current.onClick())
  act(() =>
    result.current.onClick({
      selection: { mode: 'SELECTING', anchorX: 1, anchorY: 1 },
    }),
  )
  expect(result.current.annotations).toEqual([])
})
