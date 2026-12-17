import {
  act,
  fireEvent,
  screen,
  waitForElementToBeRemoved,
  within,
} from '@testing-library/react'
import { SumerianSearchResult } from 'sumerian-dictionary/domain/SumerianWordSummary'
import {
  renderSearchPage,
  sumerianDictionaryService,
} from 'sumerian-dictionary/ui/SumerianDictionarySearch.testSupport'
import {
  sumerianStatisticsFactory,
  sumerianWordSummaryFactory,
} from 'test-support/sumerian-dictionary-fixtures'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')

const firstPage = sumerianWordSummaryFactory.buildList(25)
const secondPage = sumerianWordSummaryFactory.buildList(2)

function lemmaRows(): HTMLElement[] {
  return within(screen.getByRole('list', { name: 'Lemmata' })).getAllByRole(
    'listitem',
  )
}

beforeEach(() => {
  jest.clearAllMocks()
  sumerianDictionaryService.statistics.mockResolvedValue(
    sumerianStatisticsFactory.build(),
  )
})

it('shows the total and appends the next page on Show more', async () => {
  sumerianDictionaryService.search
    .mockResolvedValueOnce({ total: 1027, entries: firstPage })
    .mockResolvedValueOnce({ total: 1027, entries: secondPage })
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  expect(
    await screen.findByText('Showing 25 of 1,027 lemmata'),
  ).toHaveAttribute('role', 'status')
  expect(lemmaRows()).toHaveLength(25)

  fireEvent.click(
    screen.getByRole('button', { name: 'Show more (1,002 left)' }),
  )
  expect(
    await screen.findByRole('button', { name: 'Show more (1,000 left)' }),
  ).toBeInTheDocument()
  expect(lemmaRows()).toHaveLength(27)
  expect(screen.getByText('Showing 27 of 1,027 lemmata')).toBeInTheDocument()
  expect(within(lemmaRows()[25]).getByRole('link')).toHaveFocus()
  expect(sumerianDictionaryService.search).toHaveBeenLastCalledWith(
    {
      query: 'lugal',
      kind: 'words',
      source: 'attinger',
      limit: 25,
      offset: 25,
    },
    expect.any(AbortSignal),
  )
})

it('hides Show more when everything is shown', async () => {
  sumerianDictionaryService.search.mockResolvedValueOnce({
    total: 2,
    entries: secondPage,
  })
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  expect(await screen.findByText('Showing 2 of 2 lemmata')).toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: /Show more/ }),
  ).not.toBeInTheDocument()
})

it('reports a failed Show more and lets it be tried again', async () => {
  const lastPage = sumerianWordSummaryFactory.buildList(5)
  sumerianDictionaryService.search
    .mockResolvedValueOnce({ total: 30, entries: firstPage })
    .mockRejectedValueOnce(new Error('Server unavailable'))
    .mockResolvedValueOnce({ total: 30, entries: lastPage })
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  fireEvent.click(
    await screen.findByRole('button', { name: 'Show more (5 left)' }),
  )
  expect(await screen.findByText('Server unavailable')).toBeInTheDocument()
  expect(lemmaRows()).toHaveLength(25)
  fireEvent.click(screen.getByRole('button', { name: 'Show more (5 left)' }))
  await waitForElementToBeRemoved(() =>
    screen.queryByRole('button', { name: 'Loading more…' }),
  )
  expect(screen.queryByText('Server unavailable')).not.toBeInTheDocument()
  expect(lemmaRows()).toHaveLength(30)
  expect(
    screen.queryByRole('button', { name: /Show more/ }),
  ).not.toBeInTheDocument()
  const offsets = sumerianDictionaryService.search.mock.calls.map(
    ([query]) => query.offset,
  )
  expect(offsets).toEqual([0, 25, 25])
})

it('skips rows already shown and asks for the page after the one received', async () => {
  sumerianDictionaryService.search
    .mockResolvedValueOnce({ total: 60, entries: firstPage })
    .mockResolvedValueOnce({
      total: 60,
      entries: [firstPage[24], ...secondPage],
    })
    .mockResolvedValueOnce({ total: 60, entries: [] })
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  fireEvent.click(
    await screen.findByRole('button', { name: 'Show more (35 left)' }),
  )
  fireEvent.click(
    await screen.findByRole('button', { name: 'Show more (33 left)' }),
  )
  await waitForElementToBeRemoved(() =>
    screen.queryByRole('button', { name: 'Loading more…' }),
  )
  expect(
    screen.queryByRole('button', { name: /Show more/ }),
  ).not.toBeInTheDocument()
  expect(lemmaRows()).toHaveLength(27)
  expect(sumerianDictionaryService.search).toHaveBeenLastCalledWith(
    {
      query: 'lugal',
      kind: 'words',
      source: 'attinger',
      limit: 25,
      offset: 28,
    },
    expect.any(AbortSignal),
  )
})

it('hides Show more when a page adds no new rows', async () => {
  sumerianDictionaryService.search
    .mockResolvedValueOnce({ total: 30, entries: firstPage })
    .mockResolvedValueOnce({ total: 30, entries: [] })
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  fireEvent.click(
    await screen.findByRole('button', { name: 'Show more (5 left)' }),
  )
  await waitForElementToBeRemoved(() =>
    screen.queryByRole('button', { name: 'Loading more…' }),
  )
  expect(
    screen.queryByRole('button', { name: /Show more/ }),
  ).not.toBeInTheDocument()
  expect(lemmaRows()).toHaveLength(25)
  expect(within(lemmaRows()[24]).getByRole('link')).toHaveFocus()
})

it('returns focus to the last row after a Show more that adds nothing', async () => {
  sumerianDictionaryService.search
    .mockResolvedValueOnce({ total: 30, entries: firstPage })
    .mockResolvedValueOnce({ total: 30, entries: secondPage.slice(0, 1) })
    .mockResolvedValueOnce({ total: 30, entries: [] })
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  fireEvent.click(
    await screen.findByRole('button', { name: 'Show more (5 left)' }),
  )
  const showMore = await screen.findByRole('button', {
    name: 'Show more (4 left)',
  })
  expect(within(lemmaRows()[25]).getByRole('link')).toHaveFocus()
  showMore.focus()
  fireEvent.click(showMore)
  await waitForElementToBeRemoved(() =>
    screen.queryByRole('button', { name: /Loading more…|Show more/ }),
  )
  expect(within(lemmaRows()[25]).getByRole('link')).toHaveFocus()
})

it('drops the appended rows when the query changes during Show more', async () => {
  const kingPage = sumerianWordSummaryFactory.buildList(3)
  let resolvePendingPage: (result: SumerianSearchResult) => void = () => {}
  sumerianDictionaryService.search
    .mockResolvedValueOnce({ total: 30, entries: firstPage })
    .mockReturnValueOnce(
      new Promise((resolve) => {
        resolvePendingPage = resolve
      }),
    )
    .mockResolvedValueOnce({ total: 3, entries: kingPage })
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  fireEvent.click(
    await screen.findByRole('button', { name: 'Show more (5 left)' }),
  )
  fireEvent.click(screen.getByRole('link', { name: 'king' }))
  expect(await screen.findByText('Showing 3 of 3 lemmata')).toBeInTheDocument()
  await act(async () => resolvePendingPage({ total: 30, entries: secondPage }))
  expect(lemmaRows()).toHaveLength(3)
  expect(sumerianDictionaryService.search).toHaveBeenLastCalledWith(
    { query: 'king', kind: 'words', source: 'attinger', limit: 25, offset: 0 },
    expect.any(AbortSignal),
  )
})
