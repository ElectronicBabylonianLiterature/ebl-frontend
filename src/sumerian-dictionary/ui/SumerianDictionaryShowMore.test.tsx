import React from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SessionContext from 'auth/SessionContext'
import MemorySession from 'auth/Session'
import { SumerianSearchResult } from 'sumerian-dictionary/domain/SumerianWordSummary'
import SumerianDictionaryShowMore from 'sumerian-dictionary/ui/SumerianDictionaryShowMore'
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

it('keeps the busy button focused and ignores clicks while loading', async () => {
  const firstPage = sumerianWordSummaryFactory.buildList(25)
  let resolvePendingPage: (result: SumerianSearchResult) => void = () => {}
  sumerianDictionaryService.search
    .mockResolvedValueOnce({ total: 30, entries: firstPage })
    .mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePendingPage = resolve
      }),
    )
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  const button = await screen.findByRole('button', {
    name: 'Show more (5 left)',
  })
  button.focus()
  fireEvent.click(button)
  expect(button).toHaveAccessibleName('Loading more…')
  expect(button).toHaveAttribute('aria-busy', 'true')
  expect(button).toHaveAttribute('aria-disabled', 'true')
  expect(button).toBeEnabled()
  expect(button).toHaveFocus()
  fireEvent.click(button)
  expect(sumerianDictionaryService.search).toHaveBeenCalledTimes(2)
  await act(async () =>
    resolvePendingPage({
      total: 30,
      entries: sumerianWordSummaryFactory.buildList(5),
    }),
  )
  const rows = within(
    screen.getByRole('list', { name: 'Lemmata' }),
  ).getAllByRole('listitem')
  expect(within(rows[25]).getByRole('link')).toHaveFocus()
  expect(screen.getByText('Showing 30 of 30 lemmata')).toBeInTheDocument()
})

it('leaves the focus where the reader moved it while loading', async () => {
  let resolvePendingPage: (result: SumerianSearchResult) => void = () => {}
  sumerianDictionaryService.search
    .mockResolvedValueOnce({
      total: 30,
      entries: sumerianWordSummaryFactory.buildList(25),
    })
    .mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePendingPage = resolve
      }),
    )
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  const button = await screen.findByRole('button', {
    name: 'Show more (5 left)',
  })
  button.focus()
  fireEvent.click(button)
  const field = screen.getByLabelText('Search Sumerian lemmata')
  field.focus()
  await act(async () =>
    resolvePendingPage({
      total: 30,
      entries: sumerianWordSummaryFactory.buildList(5),
    }),
  )
  expect(screen.getByText('Showing 30 of 30 lemmata')).toBeInTheDocument()
  expect(field).toHaveFocus()
})

it('clears the status when the query is removed', async () => {
  sumerianDictionaryService.search.mockResolvedValue({
    total: 1,
    entries: [sumerianWordSummaryFactory.build()],
  })
  sumerianDictionaryService.findSummaries.mockResolvedValue([
    sumerianWordSummaryFactory.build(),
  ])
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  const status = await screen.findByText('Showing 1 of 1 lemma')
  fireEvent.change(screen.getByLabelText('Search Sumerian lemmata'), {
    target: { value: '' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Search' }))
  await screen.findByText('Selected entries')
  expect(status).toBeEmptyDOMElement()
  expect(status).toHaveAttribute('role', 'status')
})

it('shows the count left when not loading', () => {
  render(
    <MemoryRouter>
      <SessionContext.Provider value={new MemorySession([])}>
        <SumerianDictionaryShowMore
          remaining={1200}
          loading={false}
          onShowMore={jest.fn()}
        />
      </SessionContext.Provider>
    </MemoryRouter>,
  )
  expect(
    screen.getByRole('button', { name: 'Show more (1,200 left)' }),
  ).toHaveAttribute('aria-busy', 'false')
})
