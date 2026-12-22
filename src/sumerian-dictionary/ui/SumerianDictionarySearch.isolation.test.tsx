import React from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import SessionContext from 'auth/SessionContext'
import MemorySession from 'auth/Session'
import SumerianDictionarySearchPage from 'sumerian-dictionary/ui/SumerianDictionarySearchPage'
import { sumerianDictionaryService } from 'sumerian-dictionary/ui/SumerianDictionarySearch.testSupport'
import {
  sumerianStatisticsFactory,
  sumerianWordSummaryFactory,
} from 'test-support/sumerian-dictionary-fixtures'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')

const lugal = sumerianWordSummaryFactory.build({ citationForm: 'lugal' })
const umun = sumerianWordSummaryFactory.build({ citationForm: 'umun' })
const dug = sumerianWordSummaryFactory.build({ citationForm: 'dug₄' })

function HistoryButtons(): JSX.Element {
  const navigate = useNavigate()
  return (
    <>
      <button type="button" onClick={(): void => void navigate(-1)}>
        Back
      </button>
      <button type="button" onClick={(): void => void navigate(1)}>
        Forward
      </button>
    </>
  )
}

function renderWithHistory(): void {
  render(
    <MemoryRouter initialEntries={['/tools/sumerian-dictionary?query=lu']}>
      <SessionContext.Provider value={new MemorySession(['read:sumerian-lex'])}>
        <SumerianDictionarySearchPage
          sumerianDictionaryService={sumerianDictionaryService}
        />
        <HistoryButtons />
      </SessionContext.Provider>
    </MemoryRouter>,
  )
}

function result(name: RegExp): HTMLElement | null {
  return within(screen.getByRole('list', { name: 'Lemmata' })).queryByRole(
    'link',
    { name },
  )
}

async function showMore(): Promise<void> {
  await userEvent.click(
    await screen.findByRole('button', { name: 'Show more (2 left)' }),
  )
  expect(await screen.findByText('Showing 2 of 3 lemmata')).toBeInTheDocument()
}

async function searchFor(query: string): Promise<void> {
  const field = screen.getByRole('searchbox')
  await userEvent.clear(field)
  await userEvent.type(field, `${query}{enter}`)
}

beforeEach(() => {
  jest.clearAllMocks()
  sumerianDictionaryService.statistics.mockResolvedValue(
    sumerianStatisticsFactory.build(),
  )
  sumerianDictionaryService.findSummaries.mockResolvedValue([])
  sumerianDictionaryService.search
    .mockResolvedValueOnce({ total: 3, entries: [lugal] })
    .mockResolvedValueOnce({ total: 3, entries: [umun] })
})

it('does not mix loaded results into the next search', async () => {
  sumerianDictionaryService.search.mockResolvedValueOnce({
    total: 1,
    entries: [dug],
  })
  renderWithHistory()
  await showMore()
  await searchFor('dug')
  expect(await screen.findByText('Showing 1 of 1 lemma')).toBeInTheDocument()
  expect(result(/dug₄/)).toBeInTheDocument()
  expect(result(/umun/)).not.toBeInTheDocument()
  expect(result(/lugal/)).not.toBeInTheDocument()
})

it('requests a failed search again on Retry', async () => {
  sumerianDictionaryService.search
    .mockRejectedValueOnce(new Error('Search unavailable'))
    .mockResolvedValueOnce({ total: 1, entries: [dug] })
  renderWithHistory()
  await showMore()
  await searchFor('dug')
  await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))
  expect(await screen.findByText('Showing 1 of 1 lemma')).toBeInTheDocument()
  expect(result(/lugal/)).not.toBeInTheDocument()
  expect(sumerianDictionaryService.search).toHaveBeenCalledTimes(4)
})

it('keeps the search field in step with the results on Back and Forward', async () => {
  sumerianDictionaryService.search.mockResolvedValueOnce({
    total: 1,
    entries: [dug],
  })
  renderWithHistory()
  await showMore()
  await searchFor('dug')
  expect(await screen.findByText('Showing 1 of 1 lemma')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Back' }))
  expect(await screen.findByText('Showing 2 of 3 lemmata')).toBeInTheDocument()
  expect(screen.getByRole('searchbox')).toHaveValue('lu')
  expect(result(/umun/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Forward' }))
  expect(await screen.findByText('Showing 1 of 1 lemma')).toBeInTheDocument()
  expect(screen.getByRole('searchbox')).toHaveValue('dug')
  expect(result(/umun/)).not.toBeInTheDocument()
  expect(sumerianDictionaryService.search).toHaveBeenCalledTimes(3)
})
