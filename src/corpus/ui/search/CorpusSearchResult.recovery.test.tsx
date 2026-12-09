import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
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

it.each(['partial', 'missing chapter', 'legacy missing variant'])(
  'refreshes a %s preview once and offers a working manual retry',
  async (failure) => {
    const { service, start, partial } = renderSearch([0, 1])
    if (failure !== 'partial') {
      service.findChapterDisplay.mockRejectedValue(
        new ApiError(
          'Unavailable',
          {},
          failure === 'missing chapter' ? 404 : 500,
        ),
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
        <RefreshCorpusMatches chapterId={partial.id} />
      </CorpusSearchRecovery>
    </DataLoadingContext.Provider>
  )
  const view = render(panel(false))
  expect(service.invalidateChapterDisplayCache).not.toHaveBeenCalled()
  view.rerender(panel(true))
  expect(service.invalidateChapterDisplayCache).toHaveBeenCalledTimes(1)
  expect(focusSummaryOnLoad.current).toBe(false)
})
