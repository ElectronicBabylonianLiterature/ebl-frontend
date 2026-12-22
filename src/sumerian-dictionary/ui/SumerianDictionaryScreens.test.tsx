import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SessionContext from 'auth/SessionContext'
import MemorySession, { guestSession, Session } from 'auth/Session'
import MarkupService from 'markup/application/MarkupService'
import {
  SumerianDictionarySearchScreen,
  SumerianWordScreen,
} from 'sumerian-dictionary/ui/SumerianDictionaryScreens'
import { sumerianDictionaryService } from 'sumerian-dictionary/ui/SumerianDictionarySearch.testSupport'
import { waitForSpinnerToBeRemoved } from 'test-support/waitForSpinnerToBeRemoved'
import { sumerianStatisticsFactory } from 'test-support/sumerian-dictionary-fixtures'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')
jest.mock('markup/application/MarkupService')

const markupService = new (MarkupService as jest.Mock<
  jest.Mocked<MarkupService>
>)()

function renderScreen(
  screenElement: JSX.Element,
  session: Session,
  initialEntry = '/tools/sumerian-dictionary',
): void {
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <SessionContext.Provider value={session}>
        {screenElement}
      </SessionContext.Provider>
    </MemoryRouter>,
  )
}

function searchScreen(): JSX.Element {
  return (
    <SumerianDictionarySearchScreen
      sumerianDictionaryService={sumerianDictionaryService}
    />
  )
}

function wordScreen(encodedId = 'o1'): JSX.Element {
  return (
    <SumerianWordScreen
      encodedId={encodedId}
      sumerianDictionaryService={sumerianDictionaryService}
      markupService={markupService}
    />
  )
}

beforeEach(() => {
  jest.clearAllMocks()
  sumerianDictionaryService.statistics.mockResolvedValue(
    sumerianStatisticsFactory.build(),
  )
  sumerianDictionaryService.findSummaries.mockResolvedValue([])
})

it('asks a guest to log in and fetches nothing', () => {
  renderScreen(searchScreen(), guestSession)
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
  renderScreen(
    searchScreen(),
    new MemorySession(['read:realia']),
    '/tools/sumerian-dictionary?query=lugal',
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

it('loads the search page for a reader', async () => {
  renderScreen(searchScreen(), new MemorySession(['read:sumerian-lex']))
  expect(
    await screen.findByLabelText('Search Sumerian lemmata'),
  ).toBeInTheDocument()
  await waitForSpinnerToBeRemoved(screen)
})

it('tells a reader without the read:sumerian-lex scope and fetches nothing', () => {
  renderScreen(wordScreen(), new MemorySession([]))
  expect(
    screen.getByText(
      /Your account does not have access to the Sumerian Dictionary yet/,
    ),
  ).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Tools' })).toBeInTheDocument()
  expect(sumerianDictionaryService.find).not.toHaveBeenCalled()
})

it('asks a guest to log in on an entry link', () => {
  renderScreen(wordScreen(), guestSession)
  expect(
    screen.getByText('Please log in to browse the Sumerian Dictionary.'),
  ).toBeInTheDocument()
  expect(sumerianDictionaryService.find).not.toHaveBeenCalled()
})

it('answers a malformed entry id without asking the API', () => {
  renderScreen(wordScreen('%E0%A4%A'), new MemorySession(['read:sumerian-lex']))
  expect(
    screen.getByRole('heading', { name: 'Entry not found' }),
  ).toBeInTheDocument()
  expect(screen.getByText('%E0%A4%A')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Tools' })).toBeInTheDocument()
  expect(sumerianDictionaryService.find).not.toHaveBeenCalled()
})
