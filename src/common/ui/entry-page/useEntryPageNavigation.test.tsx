import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import useEntryPageNavigation from 'common/ui/entry-page/useEntryPageNavigation'
import { EntryNavSection } from 'common/ui/entry-page/entryNavSections'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'

const sections: readonly EntryNavSection[] = [
  { id: 'meanings', label: 'Meanings', subsections: [] },
  {
    id: 'signs',
    label: 'Signs',
    subsections: [],
    anchors: ['signs-key'],
  },
]

function Entry(): JSX.Element {
  const { openSections, toggleSection, navigateToSection } =
    useEntryPageNavigation('top', sections)
  const navigate = useNavigate()
  return (
    <>
      <div id="top" />
      <p>{openSections.signs ? 'Signs open' : 'Signs closed'}</p>
      <div id="signs-key" data-testid="signs-key" />
      <button onClick={(): void => toggleSection('signs')}>Toggle</button>
      <button onClick={(): void => navigateToSection('signs')}>Signs</button>
      <button onClick={(): void => navigateToSection('signs-key')}>Key</button>
      <button onClick={(): void => void navigate(-1)}>Back</button>
      <button onClick={(): void => void navigate(1)}>Forward</button>
    </>
  )
}

function renderEntry(): ReturnType<typeof render> {
  return render(
    <MemoryRouter initialEntries={['/entry']}>
      <Entry />
    </MemoryRouter>,
  )
}

function twoFrames(): Promise<void> {
  return new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  )
}

async function click(name: string): Promise<void> {
  await userEvent.click(screen.getByRole('button', { name }))
}

beforeEach(() => {
  installMockIntersectionObserver()
})

it('reopens a collapsed section when Forward returns to its link', async () => {
  renderEntry()
  await click('Signs')
  await click('Toggle')
  expect(screen.getByText('Signs closed')).toBeInTheDocument()
  await click('Back')
  await click('Forward')
  expect(await screen.findByText('Signs open')).toBeInTheDocument()
})

it('opens the section of a part that has no entry in the menu', async () => {
  renderEntry()
  await click('Toggle')
  expect(screen.getByText('Signs closed')).toBeInTheDocument()
  await click('Key')
  expect(await screen.findByText('Signs open')).toBeInTheDocument()
})

it('drops a pending scroll when the entry closes', async () => {
  const cancelAnimationFrame = jest.spyOn(window, 'cancelAnimationFrame')
  const { unmount } = renderEntry()
  await click('Signs')
  unmount()
  expect(cancelAnimationFrame).toHaveBeenCalled()
  cancelAnimationFrame.mockRestore()
})

it('drops the scroll to a part left by a quick Back', async () => {
  renderEntry()
  fireEvent.click(screen.getByRole('button', { name: 'Key' }))
  fireEvent.click(screen.getByRole('button', { name: 'Back' }))
  await twoFrames()
  expect(screen.getByTestId('signs-key')).not.toHaveFocus()
})

it('drops a scheduled scroll when the browser reports Back', async () => {
  renderEntry()
  fireEvent.click(screen.getByRole('button', { name: 'Key' }))
  fireEvent.popState(window)
  await twoFrames()
  expect(screen.getByTestId('signs-key')).not.toHaveFocus()
})

it('skips a section link that renders after the browser reported Back', async () => {
  renderEntry()
  const key = screen.getByRole('button', { name: 'Key' })
  act(() => {
    key.click()
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  await twoFrames()
  expect(screen.getByTestId('signs-key')).not.toHaveFocus()
  await click('Back')
  await click('Key')
  await twoFrames()
  expect(screen.getByTestId('signs-key')).toHaveFocus()
})

it('scrolls to a section link followed after the browser reported Back', async () => {
  renderEntry()
  fireEvent.popState(window)
  await click('Key')
  await twoFrames()
  expect(screen.getByTestId('signs-key')).toHaveFocus()
})
