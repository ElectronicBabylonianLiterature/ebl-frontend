import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import {
  region,
  renderWordAndWait,
} from 'sumerian-dictionary/ui/SumerianWordDisplay.testSupport'
import { sumerianWordFactory } from 'test-support/sumerian-dictionary-fixtures'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')
jest.mock('markup/application/MarkupService')

beforeEach(() => {
  jest.clearAllMocks()
  installMockIntersectionObserver()
})

const ela = {
  work: 'ELA',
  passage: '12',
  etcsl: '1.8.2.3',
  compositionId: 'c-1',
}

it('opens each cited work for its ETCSL edition, or says there is none', async () => {
  await renderWordAndWait(
    sumerianWordFactory.build({
      citations: [
        ela,
        { work: 'InBil.', passage: '', etcsl: '', compositionId: '' },
      ],
    }),
  )
  const items = within(region(/^Citations/)).getAllByRole('listitem')
  expect(items.map((item) => item.textContent)).toEqual([
    'ELA ▾ 12',
    'InBil. ▾',
  ])
  const button = within(items[0]).getByRole('button', {
    name: 'ELA, show citation',
  })
  expect(button).toHaveTextContent(/^ELA ▾$/)
  expect(button).toHaveAccessibleDescription('12')
  expect(
    within(items[1]).getByRole('button', { name: 'InBil., show citation' }),
  ).not.toHaveAttribute('aria-describedby')
  expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(button).not.toHaveAttribute('aria-controls')
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-expanded', 'true')
  const passage = within(items[0]).getByRole('group', { name: 'ELA 12' })
  expect(passage).toHaveAttribute('id', button.getAttribute('aria-controls'))
  expect(passage).toHaveTextContent('ELA 12 · Open in ETCSL (Esc closes)')
  const link = within(passage).getByRole('link', { name: 'Open in ETCSL' })
  expect(link).toHaveAttribute(
    'href',
    'https://etcsl.orinst.ox.ac.uk/cgi-bin/etcsl.cgi?text=c.1.8.2.3',
  )
  button.focus()
  await userEvent.tab()
  expect(link).toHaveFocus()
  fireEvent.click(
    within(items[1]).getByRole('button', { name: 'InBil., show citation' }),
  )
  expect(items[1]).toHaveTextContent('InBil. · No ETCSL edition')
  fireEvent.click(button)
  expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(passage).not.toBeInTheDocument()
})

it('closes a cited passage on Escape and returns focus to its button', async () => {
  await renderWordAndWait(sumerianWordFactory.build({ citations: [ela] }))
  const button = screen.getByRole('button', { name: 'ELA, show citation' })
  fireEvent.keyDown(button, { key: 'Escape' })
  expect(button).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(button)
  const link = screen.getByRole('link', { name: 'Open in ETCSL' })
  link.focus()
  fireEvent.keyDown(link, { key: 'Enter' })
  expect(link).toBeInTheDocument()
  fireEvent.keyDown(link, { key: 'Escape' })
  expect(link).not.toBeInTheDocument()
  expect(button).toHaveAttribute('aria-expanded', 'false')
  expect(button).toHaveFocus()
})
