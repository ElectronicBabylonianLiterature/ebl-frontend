import React from 'react'
import AnnotationSession from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSession.testSupport'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Content from 'fragmentarium/ui/image-annotation/annotation-tool/Content'
import Annotation from 'fragmentarium/domain/annotation'
import { annotations } from 'test-support/test-annotation'

const annotation = annotations[0]

function renderContent(
  disabled: boolean,
  shown: Annotation = annotation,
  displayCards = true,
): {
  onDelete: jest.Mock
  setHovering: jest.Mock
  unmount: () => void
} {
  const onDelete = jest.fn().mockResolvedValue(undefined)
  const setHovering = jest.fn()
  const { unmount } = render(
    <Content
      annotation={shown}
      onDelete={onDelete}
      setHovering={setHovering}
      displayCards={displayCards}
      disabled={disabled}
    />,
    { wrapper: AnnotationSession },
  )
  return { onDelete, setHovering, unmount }
}

function pressDelete(): void {
  fireEvent.keyDown(document, { key: 'Delete' })
}

it('deletes the annotation from its card', async () => {
  const { onDelete } = renderContent(false)

  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

  expect(onDelete).toHaveBeenCalledWith(annotation)
})

it('deletes with the Delete key only on the focused card action', () => {
  const { onDelete } = renderContent(false)

  pressDelete()
  expect(onDelete).not.toHaveBeenCalled()
  const button = screen.getByRole('button', { name: 'Delete' })
  fireEvent.keyDown(button, { key: 'Delete' })
  expect(onDelete).not.toHaveBeenCalled()
  button.focus()
  fireEvent.keyDown(button, { key: 'Delete', repeat: true })
  expect(onDelete).not.toHaveBeenCalled()
  fireEvent.keyDown(button, { key: 'Delete' })

  expect(onDelete).toHaveBeenCalledWith(annotation)
})

it('ignores other keys', () => {
  const { onDelete } = renderContent(false)

  fireEvent.keyDown(document, { code: 'KeyA', charCode: 97 })

  expect(onDelete).not.toHaveBeenCalled()
})

it('blocks both deletes while disabled', () => {
  const { onDelete } = renderContent(true)

  expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled()
  pressDelete()

  expect(onDelete).not.toHaveBeenCalled()
})

it('tracks hovering while mounted', () => {
  const { setHovering, unmount } = renderContent(false)
  expect(setHovering).toHaveBeenLastCalledWith(annotation)

  unmount()

  expect(setHovering).toHaveBeenLastCalledWith(null)
  pressDelete()
})

it('shows the value and sign of a current annotation', () => {
  renderContent(false)

  expect(screen.getByText('kur/ KUR')).toBeInTheDocument()
})

it('shows an outdated annotation without a sign name', () => {
  renderContent(false, {
    ...annotation,
    outdated: true,
    data: { ...annotation.data, signName: '' },
  })

  expect(screen.getByText('kur')).toBeInTheDocument()
})

it('hides the card when cards are not displayed', () => {
  const { onDelete } = renderContent(false, annotation, false)
  pressDelete()
  expect(onDelete).not.toHaveBeenCalled()

  expect(
    screen.queryByRole('button', { name: 'Delete' }),
  ).not.toBeInTheDocument()
})

it('ignores held keys and editing a field', () => {
  const { onDelete } = renderContent(false)
  fireEvent.keyDown(document, { key: 'Delete', repeat: true })
  render(<input aria-label="field" />)
  fireEvent.keyDown(screen.getByLabelText('field'), { key: 'Delete' })
  expect(onDelete).not.toHaveBeenCalled()
})
