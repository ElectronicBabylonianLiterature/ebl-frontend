import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router-dom'
import SessionContext from 'auth/SessionContext'
import MemorySession, { Session } from 'auth/Session'
import SumerianDictionarySearchPage from 'sumerian-dictionary/ui/SumerianDictionarySearchPage'
import { sumerianDictionaryService } from 'sumerian-dictionary/ui/SumerianDictionarySearch.testSupport'
import {
  sumerianStatisticsFactory,
  sumerianWordSummaryFactory,
} from 'test-support/sumerian-dictionary-fixtures'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')

const lugal = sumerianWordSummaryFactory.build({ citationForm: 'lugal' })
const umun = sumerianWordSummaryFactory.build({ citationForm: 'umun' })

function BackButton(): JSX.Element {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={(): void => void navigate(-1)}>
      Back
    </button>
  )
}

function SearchPageWithHistory({ session }: { session: Session }): JSX.Element {
  return (
    <SessionContext.Provider value={session}>
      <SumerianDictionarySearchPage
        sumerianDictionaryService={sumerianDictionaryService}
      />
      <BackButton />
    </SessionContext.Provider>
  )
}

function showSearchWithHistory(session: Session): (next: Session) => void {
  const { rerender } = render(
    <MemoryRouter initialEntries={['/tools/sumerian-dictionary?query=lu']}>
      <SearchPageWithHistory session={session} />
    </MemoryRouter>,
  )
  return (next: Session): void =>
    rerender(
      <MemoryRouter initialEntries={['/tools/sumerian-dictionary?query=lu']}>
        <SearchPageWithHistory session={next} />
      </MemoryRouter>,
    )
}

async function showMoreThenOpenEntry(): Promise<void> {
  await userEvent.click(
    await screen.findByRole('button', { name: 'Show more (2 left)' }),
  )
  expect(await screen.findByText('Showing 2 of 3 lemmata')).toBeInTheDocument()
  Object.defineProperty(window, 'scrollY', { value: 420, configurable: true })
  await userEvent.click(screen.getByRole('link', { name: /umun/ }))
  Object.defineProperty(window, 'scrollY', { value: 0, configurable: true })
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
    .mockResolvedValueOnce({ total: 3, entries: [lugal] })
})

it('restores the loaded results and the scroll position on Back', async () => {
  showSearchWithHistory(new MemorySession(['read:sumerian-lex']))
  await showMoreThenOpenEntry()
  await userEvent.click(screen.getByRole('button', { name: 'Back' }))
  expect(await screen.findByText('Showing 2 of 3 lemmata')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /umun/ })).toBeInTheDocument()
  expect(window.scrollTo).toHaveBeenCalledWith(0, 420)
  expect(sumerianDictionaryService.search).toHaveBeenCalledTimes(2)
})

it('forgets the results when the session changes', async () => {
  const switchSession = showSearchWithHistory(
    new MemorySession(['read:sumerian-lex']),
  )
  await showMoreThenOpenEntry()
  switchSession(new MemorySession(['read:sumerian-lex', 'read:realia']))
  await userEvent.click(screen.getByRole('button', { name: 'Back' }))
  expect(await screen.findByText('Showing 1 of 3 lemmata')).toBeInTheDocument()
  expect(sumerianDictionaryService.search).toHaveBeenCalledTimes(3)
  expect(window.scrollTo).not.toHaveBeenCalled()
})
