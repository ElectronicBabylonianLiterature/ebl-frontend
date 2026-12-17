import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MemorySession, { guestSession } from 'auth/Session'
import { featuredSumerianWordIds } from 'sumerian-dictionary/ui/SumerianDictionaryOverview'
import {
  renderSearchPage,
  sumerianDictionaryService,
} from 'sumerian-dictionary/ui/SumerianDictionarySearch.testSupport'
import {
  sumerianStatisticsFactory,
  sumerianWordSummaryFactory,
} from 'test-support/sumerian-dictionary-fixtures'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')

beforeEach(() => {
  jest.clearAllMocks()
  sumerianDictionaryService.statistics.mockResolvedValue(
    sumerianStatisticsFactory.build(),
  )
})

it('asks a guest to log in and fetches nothing', () => {
  renderSearchPage(undefined, guestSession)
  expect(
    screen.getByText('Please log in to browse the Sumerian Dictionary.'),
  ).toBeInTheDocument()
  expect(
    screen.queryByLabelText('Search Sumerian lemmata'),
  ).not.toBeInTheDocument()
  expect(sumerianDictionaryService.statistics).not.toHaveBeenCalled()
  expect(sumerianDictionaryService.findSummaries).not.toHaveBeenCalled()
})

it('does not search a linked query without the scope', () => {
  renderSearchPage(
    '/tools/sumerian-dictionary?query=lugal',
    new MemorySession(['read:realia']),
  )
  expect(
    screen.getByText(
      /Your account does not have access to the Sumerian Dictionary yet/,
    ),
  ).toBeInTheDocument()
  expect(screen.queryByText(/Please log in/)).not.toBeInTheDocument()
  expect(sumerianDictionaryService.search).not.toHaveBeenCalled()
  expect(sumerianDictionaryService.statistics).not.toHaveBeenCalled()
})

it('shows the notice, the introduction and the statistics in order', async () => {
  sumerianDictionaryService.findSummaries.mockResolvedValue([])
  renderSearchPage()
  expect(screen.getByRole('alert')).toHaveTextContent(
    'The Sumerian Dictionary is still under active development',
  )
  expect(
    screen.getByText(/unites the Sumerian lexicon of two reference works/),
  ).toBeInTheDocument()
  expect(screen.queryByText(/Borger/)).not.toBeInTheDocument()
  const statistics = await screen.findByRole('list', { name: 'Statistics' })
  expect(
    within(statistics)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual([
    '23,903 lemmata',
    '10,356 from Attinger',
    '4,751 aligned with ePSD2',
    '13,547 ePSD2 only',
    '6,178 proper nouns',
  ])
  expect(sumerianDictionaryService.statistics).toHaveBeenCalledWith(
    expect.any(AbortSignal),
  )
})

it('shows the selected entries when there is no query', async () => {
  const featured = sumerianWordSummaryFactory.build({
    citationForm: 'nam-lugal',
  })
  sumerianDictionaryService.findSummaries.mockResolvedValue([featured])
  renderSearchPage()
  expect(await screen.findByText('Selected entries')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'nam-lugal' })).toBeInTheDocument()
  expect(sumerianDictionaryService.findSummaries).toHaveBeenCalledWith(
    featuredSumerianWordIds,
    expect.any(AbortSignal),
  )
  expect(sumerianDictionaryService.search).not.toHaveBeenCalled()
})

it('searches with the state in the URL', async () => {
  sumerianDictionaryService.search.mockResolvedValue({
    total: 1,
    entries: [sumerianWordSummaryFactory.build({ citationForm: 'dug₄' })],
  })
  renderSearchPage('/tools/sumerian-dictionary?query=dug₄&kind=names')
  expect(await screen.findByText('Showing 1 of 1 lemma')).toBeInTheDocument()
  expect(sumerianDictionaryService.search).toHaveBeenCalledWith(
    { query: 'dug₄', kind: 'names', source: 'attinger', limit: 25, offset: 0 },
    expect.any(AbortSignal),
  )
  expect(screen.getByLabelText('Search Sumerian lemmata')).toHaveValue('dug₄')
  expect(
    within(screen.getByRole('group', { name: 'Kind' })).getByLabelText(
      'Proper nouns',
    ),
  ).toBeChecked()
  expect(sumerianDictionaryService.findSummaries).not.toHaveBeenCalled()
})

it('folds the introduction and the counts into a disclosure for small screens', async () => {
  sumerianDictionaryService.findSummaries.mockResolvedValue([])
  renderSearchPage()
  const toggle = screen.getByRole('button', { name: 'About this dictionary' })
  const about = screen.getByRole('region', { name: 'About this dictionary' })
  expect(within(about).getByText(/unites the Sumerian lexicon/)).toBeVisible()
  expect(await within(about).findByRole('list')).toBeInTheDocument()
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(toggle).toHaveAttribute('aria-controls', about.id)
  await userEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  expect(about).toHaveClass('SumerianDictionary__about-content--open')
})
