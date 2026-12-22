import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { exampleQueries } from 'sumerian-dictionary/ui/SumerianDictionarySearchForm'
import {
  renderSearchPage,
  sumerianDictionaryService,
} from 'sumerian-dictionary/ui/SumerianDictionarySearch.testSupport'
import { sumerianStatisticsFactory } from 'test-support/sumerian-dictionary-fixtures'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')

beforeEach(() => {
  jest.clearAllMocks()
  sumerianDictionaryService.statistics.mockResolvedValue(
    sumerianStatisticsFactory.build(),
  )
  sumerianDictionaryService.findSummaries.mockResolvedValue([])
  sumerianDictionaryService.search.mockResolvedValue({ total: 0, entries: [] })
})

function location(): HTMLElement {
  return screen.getByTestId('location')
}

it('writes the converted query, kind and source to the URL on submit', async () => {
  renderSearchPage()
  fireEvent.change(screen.getByLabelText('Search Sumerian lemmata'), {
    target: { value: ' szu dug4 ' },
  })
  fireEvent.click(
    within(screen.getByRole('group', { name: 'Kind' })).getByLabelText(
      'Proper nouns',
    ),
  )
  fireEvent.click(
    within(screen.getByRole('group', { name: 'Source' })).getByLabelText(
      'ePSD2',
    ),
  )
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
  await waitFor(() =>
    expect(location()).toHaveTextContent(
      '/tools/sumerian-dictionary?kind=names&query=%C5%A1u%20dug%E2%82%84&source=epsd2',
    ),
  )
  expect(
    await screen.findByText(
      'No lemmata match šu dug₄ in Proper nouns from ePSD2.',
    ),
  ).toHaveAttribute('role', 'status')
})

it('selects Words and Attinger by default', async () => {
  renderSearchPage()
  await screen.findByRole('list', { name: 'Statistics' })
  expect(
    within(screen.getByRole('group', { name: 'Kind' })).getByLabelText('Words'),
  ).toBeChecked()
  expect(
    within(screen.getByRole('group', { name: 'Source' })).getByLabelText(
      'Attinger',
    ),
  ).toBeChecked()
})

it('keeps ĝ as typed', async () => {
  renderSearchPage()
  fireEvent.change(screen.getByLabelText('Search Sumerian lemmata'), {
    target: { value: 'ĝeš' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
  await waitFor(() =>
    expect(location()).toHaveTextContent(
      '/tools/sumerian-dictionary?query=%C4%9De%C5%A1',
    ),
  )
})

it.each([
  ['fève', '/tools/sumerian-dictionary?query=f%C3%A8ve'],
  ['gods, kings', '/tools/sumerian-dictionary?query=gods%2C%20kings'],
])('sends the meaning query %p as typed', async (query, url) => {
  renderSearchPage()
  fireEvent.change(screen.getByLabelText('Search Sumerian lemmata'), {
    target: { value: query },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
  await waitFor(() => expect(location()).toHaveTextContent(url))
})

it('offers the example queries as links keeping the filters', async () => {
  renderSearchPage('/tools/sumerian-dictionary?query=x&source=epsd2')
  await screen.findByText('No lemmata match x in Words from ePSD2.')
  expect(
    exampleQueries.map((example) =>
      screen.getByRole('link', { name: example }).getAttribute('href'),
    ),
  ).toEqual([
    '/tools/sumerian-dictionary?query=lugal&source=epsd2',
    '/tools/sumerian-dictionary?query=dug%E2%82%84&source=epsd2',
    '/tools/sumerian-dictionary?query=king&source=epsd2',
    '/tools/sumerian-dictionary?query=roi&source=epsd2',
    '/tools/sumerian-dictionary?query=%C5%A1u&source=epsd2',
  ])
})

it('resets the form when the URL changes', async () => {
  renderSearchPage('/tools/sumerian-dictionary?query=x')
  await screen.findByText('No lemmata match x in Words from Attinger.')
  fireEvent.click(screen.getByRole('link', { name: 'lugal' }))
  await waitFor(() =>
    expect(screen.getByLabelText('Search Sumerian lemmata')).toHaveValue(
      'lugal',
    ),
  )
})

it('names no filter in the empty status when all kinds and sources are searched', async () => {
  renderSearchPage('/tools/sumerian-dictionary?query=x&kind=all&source=any')
  expect(await screen.findByText('No lemmata match x.')).toBeInTheDocument()
})

it('keeps the form and its focus when a search is submitted', async () => {
  renderSearchPage()
  const field = screen.getByLabelText('Search Sumerian lemmata')
  const submit = screen.getByRole('button', { name: 'Search' })
  fireEvent.change(field, { target: { value: 'lugal' } })
  submit.focus()
  fireEvent.click(submit)
  await screen.findByText('No lemmata match lugal in Words from Attinger.')
  expect(screen.getByLabelText('Search Sumerian lemmata')).toBe(field)
  expect(submit).toHaveFocus()
})

it('replaces an unsent draft when the same example is followed again', async () => {
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  await screen.findByText('No lemmata match lugal in Words from Attinger.')
  const field = screen.getByLabelText('Search Sumerian lemmata')
  fireEvent.change(field, { target: { value: 'draft' } })
  fireEvent.click(screen.getByRole('link', { name: 'lugal' }))
  await waitFor(() => expect(field).toHaveValue('lugal'))
})
