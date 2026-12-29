import { ApiError } from 'http/ApiClient'
import { act } from '@testing-library/react'
import {
  fragmentService,
  initial,
  invalidate,
  resetAnnotationState,
  setUp,
} from 'fragmentarium/ui/image-annotation/annotation-tool/useFragmentAnnotationState.testSupport'
import { annotations as existingAnnotations } from 'test-support/test-annotation'
import Annotation, {
  AnnotationTokenType,
} from 'fragmentarium/domain/annotation'

type PendingWrite = {
  resolve: () => void
  reject: (error: Error) => void
}

function holdNextWrite(): PendingWrite {
  const pending: PendingWrite = { resolve: jest.fn(), reject: jest.fn() }
  fragmentService.updateAnnotations.mockImplementationOnce(
    () =>
      new Promise((resolve, reject) => {
        pending.resolve = () => resolve({ ...initial, annotationRevision: 1 })
        pending.reject = reject
      }),
  )
  return pending
}

beforeEach(() => {
  resetAnnotationState()
  window.confirm = jest.fn().mockReturnValue(true)
})

it('keeps the annotations when deleting everything is rejected', async () => {
  const error = new Error('deletion rejected')
  fragmentService.updateAnnotations.mockRejectedValueOnce(error)
  const { result } = setUp()
  act(() => result.current.toggleAutomaticSelection())

  await act(async () => result.current.deleteAllAnnotations())

  expect(result.current.error).toBe(error)
  expect(result.current.annotations).toHaveLength(1)
  expect(result.current.isAutomaticSelected).toBe(true)
  expect(result.current.isDeleting).toBe(false)
})

it('resets the tool state once deleting everything succeeds', async () => {
  const { result } = setUp()
  act(() => result.current.toggleAutomaticSelection())

  await act(async () => result.current.deleteAllAnnotations())

  expect(result.current.isAutomaticSelected).toBe(false)
})

it('sends a later write only after the earlier one has settled', async () => {
  const firstWrite = holdNextWrite()
  const { result } = setUp()

  act(() => result.current.saveCurrentAnnotations())
  await act(async () => result.current.deleteAllAnnotations())

  expect(fragmentService.updateAnnotations).toHaveBeenCalledTimes(1)
  expect(result.current.isWriting).toBe(true)

  await act(async () => firstWrite.resolve())

  expect(fragmentService.updateAnnotations).toHaveBeenCalledTimes(2)
  expect(fragmentService.updateAnnotations).toHaveBeenLastCalledWith({
    ...initial,
    annotationRevision: 1,
    annotations: [],
  })
  expect(result.current.isWriting).toBe(false)
})

it('still sends a queued write when the earlier one fails', async () => {
  const error = new Error('save failed')
  const firstWrite = holdNextWrite()
  const { result } = setUp()

  let deletion: Promise<void> = Promise.resolve()
  act(() => result.current.saveCurrentAnnotations())
  await act(async () => {
    deletion = result.current.onDelete(existingAnnotations[0])
  })
  await act(async () => firstWrite.reject(error))

  await expect(deletion).resolves.toBeUndefined()
  expect(fragmentService.updateAnnotations).toHaveBeenCalledTimes(2)
  expect(result.current.error).toBeNull()
})

it('clears an earlier error once a later write succeeds', async () => {
  fragmentService.updateAnnotations.mockRejectedValueOnce(
    new Error('save failed'),
  )
  const { result } = setUp()

  await act(async () => result.current.saveCurrentAnnotations())
  expect(result.current.error).toEqual(new Error('save failed'))

  await act(async () => result.current.saveCurrentAnnotations())
  expect(result.current.error).toBeNull()
})

it('keeps an annotation deleted while generation was loading', async () => {
  const generated = new Annotation(
    { x: 1, y: 1, width: 2, height: 2, type: 'RECTANGLE' },
    {
      id: 'generated',
      value: 'ma',
      type: AnnotationTokenType.HasSign,
      path: [0, 0, 0],
      signName: 'MA',
    },
  )
  let finishGeneration: (annotations: Annotation[]) => void = () => undefined
  fragmentService.generateAnnotations.mockReturnValueOnce(
    new Promise((resolve) => {
      finishGeneration = (annotations) => resolve({ ...initial, annotations })
    }),
  )
  const { result } = setUp()

  act(() => {
    result.current.generateAnnotations()
  })
  await act(async () => result.current.onDelete(existingAnnotations[0]))
  await act(async () => finishGeneration([generated]))

  expect(result.current.annotations).toEqual([])
})

it.each([401, 403, 404, 409])(
  'stops queued saves after status %i',
  async (status) => {
    const first = holdNextWrite()
    const { result } = setUp()
    act(() => result.current.saveCurrentAnnotations())
    await act(async () => result.current.deleteAllAnnotations())
    const conflict = new ApiError('Access changed', {}, status)
    await act(async () => first.reject(conflict))
    expect(invalidate).toHaveBeenCalledWith(conflict)
    expect(fragmentService.updateAnnotations).toHaveBeenCalledTimes(1)
    expect(result.current.annotations).toHaveLength(1)
  },
)

it('rejects generated boxes from a stale annotation set', async () => {
  fragmentService.generateAnnotations.mockResolvedValueOnce({
    ...initial,
    annotationRevision: 42,
  })
  const { result } = setUp()
  await act(async () => result.current.generateAnnotations())
  expect(invalidate).toHaveBeenCalledWith(
    expect.objectContaining({ status: 409 }),
  )
  expect(result.current.annotations).toHaveLength(1)
})

it.each(['reject', 'resolve'] as const)(
  'drops late save %s and queued operations on unmount',
  async (outcome) => {
    const first = holdNextWrite()
    const { result, unmount } = setUp()
    await act(async () => result.current.saveCurrentAnnotations())
    await act(async () => result.current.generateAnnotations())
    expect(fragmentService.generateAnnotations).not.toHaveBeenCalled()
    act(() => result.current.deleteAllAnnotations())
    unmount()
    await act(async () => first[outcome](new ApiError('conflict', {}, 409)))
    expect(invalidate).not.toHaveBeenCalled()
    expect(fragmentService.updateAnnotations).toHaveBeenCalledTimes(1)
  },
)

it('leaves newer edits intact after a delayed delete', async () => {
  const first = holdNextWrite()
  const { result } = setUp()
  await act(async () => {
    void result.current.onDelete(existingAnnotations[0])
  })
  act(() =>
    result.current.handleSelection({
      ...existingAnnotations[0],
      data: { ...existingAnnotations[0].data, value: 'changed' },
    }),
  )
  await act(async () => first.resolve())
  expect(result.current.isWriting).toBe(false)
  expect(result.current.annotations[0].data.value).toBe('changed')
  expect(result.current.dirty).toBe(true)
})

it('ignores a rejected generation after cancellation', async () => {
  fragmentService.generateAnnotations.mockRejectedValueOnce(
    new Error('cancelled'),
  )
  const { result } = setUp()
  act(() => {
    result.current.generateAnnotations()
  })
  await act(async () => result.current.cancelGeneration())
  expect(result.current.error).toBeNull()
})

it('ignores a deletion for a box that is already gone', async () => {
  const { result } = setUp([])
  await act(() => result.current.onDelete(existingAnnotations[0]))
  expect(fragmentService.updateAnnotations).not.toHaveBeenCalled()
  expect(result.current.dirty).toBe(false)
})

it('rejects new writes after a stale version invalidates the session', async () => {
  const conflict = new ApiError('Changed', {}, 409)
  fragmentService.updateAnnotations.mockRejectedValueOnce(conflict)
  const { result } = setUp()
  await act(async () => result.current.saveCurrentAnnotations())
  await act(async () => result.current.saveCurrentAnnotations())
  await act(() => result.current.onDelete(existingAnnotations[0]))
  expect(fragmentService.updateAnnotations).toHaveBeenCalledTimes(1)
  expect(result.current.error).toBe(conflict)
  expect(result.current.annotations).toHaveLength(1)
})
