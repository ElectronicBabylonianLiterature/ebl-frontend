import React from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import TextService from 'corpus/application/TextService'
import { LineDetails } from 'corpus/domain/line-details'
import { CorpusSearchResult } from 'corpus/ui/search/CorpusSearchResult'
import {
  CorpusSearchRecovery,
  RefreshCorpusMatches,
} from 'corpus/ui/search/CorpusSearchRecovery'
import { chapterWithPairs } from 'corpus/ui/search/CorpusChapterMatches.testSupport'
import { ApiError } from 'http/ApiClient'
import { DataLoadingContext } from 'http/withData'
import { corpusQueryItemFactory } from 'test-support/query-item-factory'

jest.mock('corpus/application/TextService')

function renderSearch(lines: number[]) {
  const service = new (TextService as jest.Mock<jest.Mocked<TextService>>)()
  const partial = chapterWithPairs([[0, 0]])
  service.query.mockResolvedValue({
    items: [
      corpusQueryItemFactory.build({
        textId: partial.id.textId,
        stage: partial.id.stage,
        name: partial.id.name,
        lines,
        variants: lines.map(() => 0),
      }),
    ],
    matchCountTotal: lines.length,
  })
  service.findChapterLine.mockResolvedValue(new LineDetails([], 0))
  service.findChapterDisplay.mockResolvedValue(partial)
  const start = () =>
    render(
      <MemoryRouter>
        <CorpusSearchResult
          textService={service}
          corpusQuery={{ lemmas: 'ina I' }}
        />
      </MemoryRouter>,
    )
  return { service, start, partial }
}

it.each(['partial', 'missing chapter'])(
  'refreshes a %s preview once and offers a working manual retry',
  async (failure) => {
    const { service, start, partial } = renderSearch([0, 1])
    if (failure !== 'partial') {
      service.findChapterDisplay.mockRejectedValue(
        new ApiError('Unavailable', {}, 404),
      )
    }
    start()
    await waitFor(() =>
      expect(service.findChapterDisplay).toHaveBeenCalledTimes(2),
    )
    expect(service.query).toHaveBeenCalledTimes(2)
    expect(service.invalidateChapterDisplayCache).toHaveBeenCalledTimes(1)
    expect(service.invalidateChapterDisplayCache).toHaveBeenCalledWith(
      partial.id,
    )
    service.query.mockResolvedValue({ items: [], matchCountTotal: 0 })
    await userEvent.click(
      await screen.findByRole('button', { name: 'Refresh search results' }),
    )
    expect(await screen.findByText(/Found 0/)).toHaveFocus()
    expect(service.query).toHaveBeenCalledTimes(3)
  },
)

it('retries a transient expansion failure without resetting other chapters or focus', async () => {
  const { service, start, partial } = renderSearch([0, 1, 2, 3])
  const initial = chapterWithPairs([
    [0, 0],
    [1, 0],
    [2, 0],
  ])
  const additional = chapterWithPairs([[3, 0]])
  service.query.mockResolvedValue({
    items: ['First', 'Second'].map((name) =>
      corpusQueryItemFactory.build({
        textId: partial.id.textId,
        name,
        stage: partial.id.stage,
        lines: [0, 1, 2, 3],
        variants: [0, 0, 0, 0],
      }),
    ),
    matchCountTotal: 8,
  })
  service.findChapterDisplay
    .mockResolvedValueOnce(initial)
    .mockResolvedValueOnce(initial)
    .mockResolvedValueOnce(additional)
    .mockRejectedValueOnce(new ApiError('Unavailable', {}, 500))
    .mockResolvedValueOnce(additional)

  start()
  const [first, second] = await screen.findAllByRole('group', {
    name: 'Chapter match controls',
  })
  await userEvent.click(
    within(first).getByRole('button', { name: 'Show 1 more match' }),
  )
  const firstCollapse = await within(first).findByRole('button', {
    name: 'Collapse chapter matches',
  })
  await userEvent.click(
    within(second).getByRole('button', { name: 'Show 1 more match' }),
  )

  const retry = await within(second).findByRole('button', {
    name: 'Retry loading chapter matches',
  })
  expect(retry).toHaveFocus()
  expect(
    screen.queryByRole('button', { name: 'Refresh search results' }),
  ).not.toBeInTheDocument()
  expect(firstCollapse).toBeVisible()
  expect(service.query).toHaveBeenCalledTimes(1)
  expect(service.invalidateChapterDisplayCache).not.toHaveBeenCalled()

  await userEvent.click(retry)
  expect(
    await within(second).findByRole('button', {
      name: 'Collapse chapter matches',
    }),
  ).toHaveFocus()
  expect(firstCollapse).toBeVisible()
  expect(service.query).toHaveBeenCalledTimes(1)
})

it('reacquires the search summary after a later match disappears', async () => {
  const { service, start } = renderSearch([0, 1, 2, 3])
  service.findChapterDisplay.mockResolvedValueOnce(
    chapterWithPairs([
      [0, 0],
      [1, 0],
      [2, 0],
    ]),
  )
  start()
  const more = await screen.findByRole('button', { name: 'Show 1 more match' })
  service.query.mockResolvedValue({ items: [], matchCountTotal: 0 })
  await userEvent.click(more)
  expect(await screen.findByText(/Found 0/)).toBeVisible()
  expect(service.findChapterDisplay).toHaveBeenCalledTimes(2)
  expect(service.query).toHaveBeenCalledTimes(2)
})

it('waits for the Corpus tab before recovering unavailable matches', () => {
  const { service, partial } = renderSearch([0])
  const focusSummaryOnLoad = { current: false }
  const panel = (active: boolean) => (
    <DataLoadingContext.Provider value={active}>
      <CorpusSearchRecovery
        textService={service}
        focusSummaryOnLoad={focusSummaryOnLoad}
      >
        {() => <RefreshCorpusMatches chapterId={partial.id} />}
      </CorpusSearchRecovery>
    </DataLoadingContext.Provider>
  )
  const view = render(panel(false))
  expect(service.invalidateChapterDisplayCache).not.toHaveBeenCalled()
  view.rerender(panel(true))
  expect(service.invalidateChapterDisplayCache).toHaveBeenCalledTimes(1)
  expect(focusSummaryOnLoad.current).toBe(false)
})

it('recovers missing chapters independently without remounting an expanded sibling', async () => {
  const { service, start, partial } = renderSearch([0])
  const chapters = ['First', 'Second', 'Third'].map((name) =>
    corpusQueryItemFactory.build({
      ...partial.id,
      name,
      lines: [0, 1, 2, 3],
      variants: [0, 0, 0, 0],
    }),
  )
  service.query.mockResolvedValue({ items: chapters, matchCountTotal: 12 })
  const initial = chapterWithPairs([
    [0, 0],
    [1, 0],
    [2, 0],
  ])
  const additional = chapterWithPairs([[3, 0]])
  service.findChapterDisplay.mockResolvedValue(initial)
  start()
  await waitFor(() =>
    expect(
      screen.getAllByRole('button', { name: 'Show 1 more match' }),
    ).toHaveLength(3),
  )
  const [first, second, third] = screen.getAllByRole('button', {
    name: 'Show 1 more match',
  })
  service.findChapterDisplay.mockResolvedValueOnce(additional)
  await userEvent.click(first)
  const collapse = await screen.findByRole('button', {
    name: 'Collapse chapter matches',
  })
  for (const [index, button] of [second, third].entries()) {
    service.findChapterDisplay.mockRejectedValueOnce(
      new ApiError('Missing', {}, 404),
    )
    await userEvent.click(button)
    await waitFor(() => expect(service.query).toHaveBeenCalledTimes(index + 2))
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: 'Show 1 more match' }),
      ).toHaveLength(2),
    )
    expect(collapse).toBeVisible()
    expect(service.invalidateChapterDisplayCache).toHaveBeenCalledTimes(
      index + 1,
    )
  }
})
