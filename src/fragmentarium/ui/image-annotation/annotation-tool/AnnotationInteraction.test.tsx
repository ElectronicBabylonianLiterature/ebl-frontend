import React from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MemorySession, { Session } from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import Annotation from 'fragmentarium/domain/annotation'
import { annotationSession } from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSession.testSupport'
import BoxControls from 'fragmentarium/ui/image-annotation/annotation-tool/BoxControls'
import FragmentAnnotation from 'fragmentarium/ui/image-annotation/annotation-tool/FragmentAnnotation'
import { maximumAnnotations } from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationBoxes'
import {
  fragmentService,
  initial,
  largeGeometry,
  resetAnnotationState,
  setUp as renderAnnotationState,
} from 'fragmentarium/ui/image-annotation/annotation-tool/useFragmentAnnotationState.testSupport'

const box = new Annotation(largeGeometry, initial.annotations[0].data)
const target = document.createElement('div')
beforeEach(() => {
  document.body.appendChild(target)
  resetAnnotationState()
})
afterEach(() => target.remove())

function setup() {
  const view = (session: Session): JSX.Element => (
    <SessionContext.Provider value={session}>
      <FragmentAnnotation
        size={{ width: 1000, height: 1000 }}
        initial={{ ...initial, annotations: [box] }}
        tokens={[]}
        fragmentService={fragmentService}
        target={target}
        pan={false}
        detailBlocked={false}
        remember={jest.fn()}
        setBusy={jest.fn()}
        invalidate={jest.fn()}
      />
    </SessionContext.Provider>
  )
  const { rerender } = render(view(annotationSession))
  const surface = screen.getByTestId('annotation__target')
  jest.spyOn(surface, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 1000,
    height: 1000,
  } as DOMRect)
  function pointer(
    type: string,
    position: number,
    pointerType = 'mouse',
  ): void {
    const event = new MouseEvent(type, {
      bubbles: true,
      clientX: position,
      clientY: position,
    })
    Object.defineProperties(event, {
      pointerId: { value: 1 },
      pointerType: { value: pointerType },
    })
    fireEvent(surface, event)
  }
  return {
    pointer,
    setSession: (session: Session) => rerender(view(session)),
    select: screen.getByRole('combobox', { name: 'Select a sign box' }),
  }
}

it.each([false, true])(
  'never commits a hover after capture release with cards shown = %s',
  (cards) => {
    const { pointer } = setup()
    if (cards) fireEvent.click(screen.getByText('Show Card'))
    pointer('pointermove', 20)
    expect(screen.getByTestId('content')).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Delete' })
    pointer('pointerdown', 20)
    expect(screen.queryByTestId('content')).not.toBeInTheDocument()
    pointer('pointermove', 80)
    pointer('pointerup', 80)
    pointer('lostpointercapture', 80)
    fireEvent.keyDown(document, { key: 'Delete' })
    expect(screen.queryByTestId('content')).not.toBeInTheDocument()
    expect(screen.getByText(/Select a reading/)).toBeVisible()
    expect(screen.getByTestId('annotation__box')).toBeInTheDocument()
    expect(fragmentService.updateAnnotations).not.toHaveBeenCalled()
  },
)

it('reassigns a reading by touch without a modifier key', async () => {
  const { pointer, select } = setup()
  pointer('pointerdown', 20, 'touch')
  pointer('pointerup', 22, 'touch')
  expect(select).toHaveValue(box.data.id)
  await userEvent.click(screen.getByRole('button', { name: 'struct' }))
  await userEvent.click(screen.getByText('Save'))
  await waitFor(() =>
    expect(fragmentService.updateAnnotations).toHaveBeenCalledTimes(1),
  )
  const [updated] =
    fragmentService.updateAnnotations.mock.calls[0][0].annotations
  expect(updated.data).toMatchObject({ id: box.data.id, value: 'struct' })
  expect(updated.geometry).toEqual(box.geometry)
})

it('allows editing and keyboard cancellation at the box limit', async (): Promise<void> => {
  const user = userEvent.setup()
  const annotations = Array.from(
    { length: maximumAnnotations },
    (_, index) =>
      new Annotation(largeGeometry, { ...box.data, id: String(index) }),
  )
  const { result } = renderAnnotationState(annotations)
  const controls = (): JSX.Element => (
    <BoxControls state={result.current} disabled={false} />
  )
  const { rerender } = render(controls())
  const select = screen.getByRole('combobox', { name: 'Select a sign box' })
  expect(select).toBeEnabled()
  expect(screen.getByRole('alert')).toHaveTextContent(
    'Limit of 4096 boxes reached. Delete boxes before adding more.',
  )
  await user.click(screen.getByText('Draw by coordinates'))
  expect(screen.getByRole('button', { name: 'Create box' })).toBeDisabled()

  fireEvent.change(select, { target: { value: '1' } })
  rerender(controls())
  expect(select).toHaveValue('1')
  expect(result.current.toggled).toBe(result.current.annotations[1])
  expect(screen.getByRole('button', { name: 'Update box' })).toBeEnabled()
  expect(
    screen.getByRole('button', { name: 'Delete selected box' }),
  ).toBeEnabled()
  screen.getByRole('button', { name: 'Cancel selection' }).focus()
  await user.keyboard('{Enter}')
  rerender(controls())
  expect(select).toHaveValue('')
  expect(screen.getByRole('button', { name: 'Create box' })).toBeDisabled()

  act(() => result.current.handleSelection(box))
  rerender(controls())
  expect(screen.getByRole('alert')).toHaveTextContent(
    'No boxes added. Remove at least 1 before trying again.',
  )
  expect(result.current.dirty).toBe(false)
  expect(fragmentService.updateAnnotations).not.toHaveBeenCalled()
})

it('creates, moves, resizes and deletes boxes with keyboard controls', async () => {
  const user = userEvent.setup()
  const { select } = setup()
  await user.selectOptions(select, box.data.id as string)
  const summary = screen.getByText('Move or resize box')
  await user.click(summary)
  const left = screen.getByLabelText('Left (%)')
  const width = screen.getByLabelText('Width (%)')
  await user.clear(left)
  await user.type(left, '99')
  expect(screen.getByRole('alert')).toHaveTextContent('inside the photograph')
  expect(screen.getByText('Update box')).toBeDisabled()
  await user.clear(left)
  await user.type(left, '12')
  await user.clear(width)
  await user.type(width, '6')
  screen.getByText('Update box').focus()
  await user.keyboard('{Enter}')
  expect(screen.getByTestId('annotation__box')).toHaveStyle({
    left: '12%',
    width: '6%',
  })
  await user.selectOptions(select, '')
  screen.getByText('Create box').focus()
  await user.keyboard('{Enter}')
  screen.getByRole('button', { name: 'struct' }).focus()
  await user.keyboard('{Enter}')
  expect(screen.getAllByTestId('annotation__box')).toHaveLength(2)
  await user.selectOptions(select, box.data.id as string)
  screen.getByText('Delete selected box').focus()
  await user.keyboard('{Enter}')
  expect(screen.getAllByTestId('annotation__box')).toHaveLength(1)
  expect(fragmentService.updateAnnotations).not.toHaveBeenCalled()
})

it.each(
  [[], ['read:fragments'], ['annotate:fragments']].map((scopes) => ({
    scopes,
  })),
)(
  'preserves selection and ignores shortcuts with scopes $scopes',
  ({ scopes }) => {
    const { pointer, select, setSession } = setup()
    pointer('pointerdown', 20)
    pointer('pointerup', 20)
    expect(select).toHaveValue(box.data.id)
    setSession(new MemorySession(scopes))
    expect(select).toBeDisabled()
    expect(screen.getByText('Save')).toBeDisabled()
    fireEvent.keyDown(document, { key: 'Escape', keyCode: 27 })
    fireEvent.keyDown(document, { key: 'Delete' })
    pointer('pointerdown', 100)
    pointer('pointerup', 200)
    expect(fragmentService.updateAnnotations).not.toHaveBeenCalled()
    setSession(annotationSession)
    expect(select).toHaveValue(box.data.id)
    expect(select).toBeEnabled()
    fireEvent.keyDown(select, { key: 'Escape', keyCode: 27 })
    expect(select).toHaveValue(box.data.id)
    fireEvent.keyDown(document, { key: 'Escape', keyCode: 27 })
    expect(select).toHaveValue('')
  },
)

it('cancels pending generation when access is paused and ignores late predictions', async () => {
  let finish!: () => void
  fragmentService.generateAnnotations.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = () =>
        resolve({
          ...initial,
          annotations: [
            new Annotation(largeGeometry, { ...box.data, id: 'late' }),
          ],
        })
    }),
  )
  const { setSession } = setup()
  fireEvent.click(screen.getByText('Generate Annotations'))
  const [, signal] = fragmentService.generateAnnotations.mock.calls[0]
  setSession(new MemorySession([]))
  expect(signal?.aborted).toBe(true)
  await act(async () => finish())
  setSession(annotationSession)
  expect(screen.getAllByTestId('annotation__box')).toHaveLength(1)
})
