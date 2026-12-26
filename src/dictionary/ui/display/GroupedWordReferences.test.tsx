import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import _ from 'lodash'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import WordReferences from 'dictionary/ui/display/WordReferences'
import { createReferenceGroups } from 'dictionary/ui/display/GroupedWordReferences'
import { cslDataFactory } from 'test-support/bibliography-fixtures'
import { ReferenceDto } from 'bibliography/domain/referenceDto'

function referenceDto(
  id: string,
  family: string,
  notes: string,
  group?: string,
): ReferenceDto {
  return {
    id,
    type: 'DISCUSSION',
    pages: '1',
    notes,
    linesCited: [],
    document: cslDataFactory.build({ id, author: [{ family, given: 'A.' }] }),
    ...(group && { group }),
  }
}

beforeEach(() => {
  window.HTMLElement.prototype.scrollIntoView = jest.fn()
})

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

const meaning = '“Mouth” of canals'
const etymology = 'Etymology of *pû*'
const references = [
  referenceDto('mayer', 'Mayer', 'Said of a *nārtu*.', meaning),
  referenceDto('soden', 'Soden', 'Cognate in Eblaite.', etymology),
  referenceDto('lambert', 'Lambert', 'The outlet of a canal.', meaning),
]

const manyReferences = [
  ..._.range(16).map((index) =>
    referenceDto(`work${index}`, `Author${index}`, `Note ${index}.`, meaning),
  ),
  ...references.slice(1, 2),
]

const headings = () =>
  screen
    .queryAllByRole('heading', { level: 4 })
    .map((heading) => heading.textContent)

const entries = () =>
  screen
    .getAllByRole('region')
    .flatMap((region) => within(region).getAllByRole('listitem'))

const filterBox = () =>
  screen.getByRole('searchbox', { name: 'Filter the references' })

test('keeps the order of the groups and puts ungrouped references last', () => {
  expect(
    createReferenceGroups([
      referenceDto('new', 'George', ''),
      ...references,
    ]).map(({ label, references }) => [label, references.map(({ id }) => id)]),
  ).toEqual([
    [meaning, ['mayer', 'lambert']],
    [etymology, ['soden']],
    ['Not yet grouped', ['new']],
  ])
})

test('shows an index and the references under headings', () => {
  render(<WordReferences references={references} />, { wrapper: MemoryRouter })

  const index = screen.getByRole('navigation', { name: 'References by group' })
  expect(
    within(index)
      .getAllByRole('link')
      .map((link) => link.textContent),
  ).toEqual(['“Mouth” of canals (2)', 'Etymology of pû (1)'])
  expect(headings()).toEqual(['“Mouth” of canals 2', 'Etymology of pû 1'])
  expect(entries()).toHaveLength(3)
  expect(screen.queryByRole('button', { name: /Show/ })).not.toBeInTheDocument()
})

test('shows the first fifteen entries, then all, then fewer again', async () => {
  render(<WordReferences references={manyReferences} />, {
    wrapper: MemoryRouter,
  })

  expect(entries()).toHaveLength(15)
  expect(headings()).toEqual(['“Mouth” of canals 16'])

  await userEvent.click(
    screen.getByRole('button', { name: 'Show all 17 references' }),
  )
  expect(entries()).toHaveLength(17)
  expect(headings()).toEqual(['“Mouth” of canals 16', 'Etymology of pû 1'])

  await userEvent.click(
    screen.getByRole('button', { name: 'Show fewer references' }),
  )
  expect(entries()).toHaveLength(15)
  expect(window.HTMLElement.prototype.scrollIntoView).toHaveBeenCalled()
})

test('shows a hidden group chosen in the index', async () => {
  render(<WordReferences references={manyReferences} />, {
    wrapper: MemoryRouter,
  })

  await userEvent.click(screen.getByRole('link', { name: /Etymology/ }))

  expect(screen.getByText(/Cognate in Eblaite/)).toBeVisible()
})

test('opens all references at a group linked from the address', async () => {
  window.history.replaceState(null, '', '/#reference-group-2')
  render(<WordReferences references={manyReferences} />, {
    wrapper: MemoryRouter,
  })

  expect(entries()).toHaveLength(17)
  expect(screen.getByText(/Cognate in Eblaite/)).toBeVisible()
  await waitFor(() =>
    expect(window.HTMLElement.prototype.scrollIntoView).toHaveBeenCalled(),
  )
})

test('filters all references by author and by words without diacritics', async () => {
  render(<WordReferences references={[...references, ...manyReferences]} />, {
    wrapper: MemoryRouter,
  })

  await userEvent.type(filterBox(), 'mayer nartu')
  expect(screen.getByRole('status')).toHaveTextContent('1 of 20 references')
  expect(entries()).toHaveLength(1)
  expect(screen.queryByRole('button', { name: /Show/ })).not.toBeInTheDocument()

  await userEvent.clear(filterBox())
  await userEvent.type(filterBox(), 'eblaite')
  expect(headings()).toEqual(['Etymology of pû 2'])

  await userEvent.clear(filterBox())
  expect(screen.getByRole('status')).toHaveTextContent(/^20 references$/)
  expect(entries()).toHaveLength(15)
})
