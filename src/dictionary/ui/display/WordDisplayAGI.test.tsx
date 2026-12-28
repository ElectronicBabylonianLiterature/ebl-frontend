import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AGI } from 'dictionary/ui/display/WordDisplayAGI'

const own = {
  mainWord: 'own',
  note: 'n',
  reference: 'r',
  AfO: 'AfO 50',
  agiID: '1',
}
const covered = {
  ...own,
  mainWord: 'covered',
  agiID: '2',
  isInIndex: true,
}

test('shows every entry when none is in the index', () => {
  render(<AGI AkkadischeGlossareUndIndices={[own, own]} />)

  expect(screen.getAllByText('own')).toHaveLength(2)
  expect(screen.queryByRole('button')).not.toBeInTheDocument()
})

test('hides the entries of the index until asked for', async () => {
  render(<AGI AkkadischeGlossareUndIndices={[own, covered]} />)

  expect(screen.queryByText('covered')).not.toBeInTheDocument()
  expect(
    screen.getByText(
      /1 of the 2 entries is also in the Akkadian Lexicographical Index/,
    ),
  ).toBeInTheDocument()

  await userEvent.click(
    screen.getByRole('button', { name: 'Show all 2 entries' }),
  )
  expect(screen.getByText('covered')).toBeInTheDocument()
  expect(screen.getByText('also in the Index')).toBeInTheDocument()

  await userEvent.click(
    screen.getByRole('button', { name: 'Show fewer entries' }),
  )
  expect(screen.queryByText('covered')).not.toBeInTheDocument()
})

test.each([
  [1, /^The only entry is/, 'Show the entry', 'Hide the entry'],
  [2, /^Both entries are/, 'Show all 2 entries', 'Hide the entries'],
  [3, /^All 3 entries are/, 'Show all 3 entries', 'Hide the entries'],
])(
  'shows no table when all %d entries are in the index',
  async (count, text, show, hide) => {
    render(<AGI AkkadischeGlossareUndIndices={Array(count).fill(covered)} />)

    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.getByText(text)).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: show }))
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: hide })).toBeInTheDocument()
  },
)
