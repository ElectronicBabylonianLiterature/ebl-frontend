import React from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import TextService from 'corpus/application/TextService'
import { ChapterDisplay } from 'corpus/domain/chapter'
import { LineDetails } from 'corpus/domain/line-details'
import LazyChapterResult from 'corpus/ui/search/CorpusChapterResult'
import { chapterWithPairs } from 'corpus/ui/search/CorpusChapterMatches.testSupport'
import { triggerIntersection } from 'test-support/intersectionObserverMock'
import { corpusQueryItemFactory } from 'test-support/query-item-factory'

jest.mock('corpus/application/TextService')
jest.mock('common/hooks/useNearViewport', () => {
  const { installMockIntersectionObserver } = jest.requireActual(
    'test-support/intersectionObserverMock',
  )
  installMockIntersectionObserver()
  return jest.requireActual('common/hooks/useNearViewport')
})

test('links a deferred chapter from the keyboard and keeps focus during hydration', async () => {
  const chapter = new ChapterDisplay({
    ...chapterWithPairs([[0, 0]]),
    textName: 'Hydrated chapter',
  })
  const loading = Promise.withResolvers<ChapterDisplay>()
  const textService = new (TextService as jest.Mock<jest.Mocked<TextService>>)()
  textService.findChapterDisplay.mockReturnValue(loading.promise)
  textService.findChapterLine.mockResolvedValue(new LineDetails([], 0))
  const result = corpusQueryItemFactory.build({
    textId: chapter.id.textId,
    name: chapter.id.name,
    stage: chapter.id.stage,
    lines: [0],
    variants: [0],
  })
  render(
    <>
      <button type="button">Previous result</button>
      <LazyChapterResult
        chapter={result}
        textService={textService}
        variantsToShow={3}
        pageIndex={0}
      />
      <button type="button">Next page</button>
    </>,
  )
  await userEvent.tab()
  expect(screen.getByRole('button', { name: 'Previous result' })).toHaveFocus()
  await userEvent.tab()

  const chapterLink = screen.getByRole('link')
  expect(chapterLink).toHaveFocus()
  expect(chapterLink).toHaveAttribute('href', chapter.url)
  expect(textService.findChapterDisplay).not.toHaveBeenCalled()

  act(() => triggerIntersection([{ id: '', isIntersecting: true }]))
  await waitFor(() =>
    expect(textService.findChapterDisplay).toHaveBeenCalledTimes(1),
  )
  await act(async () => loading.resolve(chapter))

  expect(screen.getByRole('link', { name: /Hydrated chapter/ })).toBe(
    chapterLink,
  )
  expect(chapterLink).toHaveFocus()
})
