import React from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CorpusSearchResult } from 'corpus/ui/search/CorpusSearchResult'
import TextService from 'corpus/application/TextService'
import { LineDetails } from 'corpus/domain/line-details'
import { chapterDisplayFactory } from 'test-support/chapter-fixtures'
import { corpusQueryItemFactory } from 'test-support/query-item-factory'
import { lineVariantDisplayFactory } from 'test-support/dictionary-line-fixtures'

jest.mock('corpus/application/TextService')

it('cancels a pending display when the tab is hidden without starting score requests', async () => {
  const textService = new (TextService as jest.Mock<jest.Mocked<TextService>>)()
  const chapter = chapterDisplayFactory.build({ textName: 'Delayed chapter' })
  textService.findChapterLine.mockResolvedValue(
    new LineDetails(
      [
        lineVariantDisplayFactory.build({
          reconstruction: [],
          manuscripts: [],
        }),
      ],
      0,
    ),
  )
  textService.findChapterDisplay.mockResolvedValue(chapter)
  textService.query.mockResolvedValue({
    items: [
      corpusQueryItemFactory.build({
        textId: chapter.id.textId,
        stage: chapter.id.stage,
        name: chapter.id.name,
        lines: [0],
        variants: [0],
      }),
    ],
    matchCountTotal: 1,
  })
  let finish!: (value: typeof chapter) => void
  textService.findChapterDisplay.mockReturnValueOnce(
    new Promise((resolve) => {
      finish = resolve
    }),
  )
  const panel = (active: boolean) => (
    <MemoryRouter>
      <CorpusSearchResult
        active={active}
        textService={textService}
        corpusQuery={{ lemmas: 'kur' }}
      />
    </MemoryRouter>
  )
  const view = render(panel(true))
  await waitFor(() =>
    expect(textService.findChapterDisplay).toHaveBeenCalledTimes(1),
  )
  const signal = textService.findChapterDisplay.mock.calls[0][3]
  view.rerender(panel(false))
  expect(signal?.aborted).toBe(true)
  await act(async () => {
    finish(chapter)
  })
  expect(textService.findChapterLine).not.toHaveBeenCalled()
  view.rerender(panel(true))
  expect(await screen.findByText('Delayed chapter')).toBeVisible()
  expect(textService.findChapterDisplay).toHaveBeenCalledTimes(2)
  expect(textService.query).toHaveBeenCalledTimes(1)
})
