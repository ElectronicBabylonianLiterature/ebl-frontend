import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Content from 'fragmentarium/ui/image-annotation/annotation-tool/Content'
import Annotation from 'fragmentarium/domain/annotation'
import { annotations } from 'test-support/test-annotation'

const annotation = annotations[0]
const deleteKey = { key: 'Delete', code: 'Delete' }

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
      contentScale={1}
      setHovering={setHovering}
      displayCards={displayCards}
      disabled={disabled}
    />,
  )
  return { onDelete, setHovering, unmount }
}

function pressKey(
  key: KeyboardEventInit,
  target: HTMLElement = document.body,
): void {
  fireEvent.keyDown(target, key)
  fireEvent.keyUp(target, key)
}

it('deletes the annotation from its card', async () => {
  const { onDelete } = renderContent(false)

  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

  expect(onDelete).toHaveBeenCalledWith(annotation)
})

it('deletes the annotation once on Delete keydown', () => {
  const { onDelete } = renderContent(false)

  fireEvent.keyDown(document.body, deleteKey)
  expect(onDelete).toHaveBeenCalledWith(annotation)
  fireEvent.keyUp(document.body, deleteKey)
  expect(onDelete).toHaveBeenCalledTimes(1)
})

it('allows Delete while the annotation delete button has focus', () => {
  const { onDelete } = renderContent(false)
  const button = screen.getByRole('button', { name: 'Delete' })
  button.focus()
  expect(button).toHaveFocus()

  pressKey(deleteKey, button)

  expect(onDelete).toHaveBeenCalledWith(annotation)
  expect(onDelete).toHaveBeenCalledTimes(1)
})

it('ignores Delete while another button has focus', () => {
  const { onDelete } = renderContent(false)
  render(<button type="button">Show card</button>)
  const button = screen.getByRole('button', { name: 'Show card' })
  button.focus()
  expect(button).toHaveFocus()

  pressKey(deleteKey, button)

  expect(onDelete).not.toHaveBeenCalled()
})

it('leaves Delete available when the document body is editable', () => {
  const { onDelete } = renderContent(false)
  Object.defineProperty(document.body, 'isContentEditable', {
    configurable: true,
    value: true,
  })
  try {
    expect(fireEvent.keyDown(document.body, deleteKey)).toBe(true)
    fireEvent.keyUp(document.body, deleteKey)
    expect(onDelete).not.toHaveBeenCalled()
  } finally {
    Reflect.deleteProperty(document.body, 'isContentEditable')
  }
})

it.each<KeyboardEventInit>([
  { altKey: true },
  { ctrlKey: true },
  { metaKey: true },
  { shiftKey: true },
  { isComposing: true },
])('ignores Delete with %j', (options: KeyboardEventInit) => {
  const { onDelete } = renderContent(false)

  pressKey({ ...deleteKey, ...options })

  expect(onDelete).not.toHaveBeenCalled()
})

it('ignores other keys', () => {
  const { onDelete } = renderContent(false)

  pressKey({ key: 'a', code: 'KeyA' })

  expect(onDelete).not.toHaveBeenCalled()
})

it('blocks both deletes while disabled', () => {
  const { onDelete } = renderContent(true)

  expect(screen.getByRole('button', { name: 'Delete' })).toBeDisabled()
  pressKey(deleteKey)

  expect(onDelete).not.toHaveBeenCalled()
})

it('tracks hovering while mounted', () => {
  const { onDelete, setHovering, unmount } = renderContent(false)
  expect(setHovering).toHaveBeenLastCalledWith(annotation)

  unmount()

  expect(setHovering).toHaveBeenLastCalledWith(null)
  pressKey(deleteKey)
  expect(onDelete).not.toHaveBeenCalled()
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

it('keeps Delete available for a hovered annotation with its card hidden', () => {
  const { onDelete } = renderContent(false, annotation, false)

  expect(
    screen.queryByRole('button', { name: 'Delete' }),
  ).not.toBeInTheDocument()
  pressKey(deleteKey)
  expect(onDelete).toHaveBeenCalledWith(annotation)
})
