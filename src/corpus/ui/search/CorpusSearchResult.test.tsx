import React from 'react'
import { act, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { CorpusSearchResult } from 'corpus/ui/search/CorpusSearchResult'
import TextService from 'corpus/application/TextService'
import { CorpusQuery } from 'query/CorpusQuery'
import { CorpusQueryResult } from 'query/QueryResult'
import { LineDetails } from 'corpus/domain/line-details'
import { chapterDisplayFactory } from 'test-support/chapter-fixtures'
import { corpusQueryItemFactory } from 'test-support/query-item-factory'
import { lineVariantDisplayFactory } from 'test-support/dictionary-line-fixtures'

jest.mock('corpus/application/TextService')

const textService = new (TextService as jest.Mock<jest.Mocked<TextService>>)()

function renderResult(
  result: CorpusQueryResult,
  corpusQuery: CorpusQuery = { lemmas: 'kur' },
): void {
  textService.query.mockResolvedValue(result)
  render(
    <MemoryRouter>
      <CorpusSearchResult textService={textService} corpusQuery={corpusQuery} />
    </MemoryRouter>,
  )
}

function itemOf(
  chapter = chapterDisplayFactory.build(),
  lines: readonly number[] = [0],
) {
  textService.findChapterDisplay.mockResolvedValue(chapter)
  return corpusQueryItemFactory.build({
    textId: chapter.id.textId,
    stage: chapter.id.stage,
    name: chapter.id.name,
    lines,
    variants: lines.map(() => 0),
  })
}

beforeEach(() => {
  jest.clearAllMocks()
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
})

it('counts the chapters when the line count is unknown', async () => {
  renderResult({ items: [], matchCountTotal: null })

  expect(await screen.findByText('Found 0 chapters')).toBeVisible()
})

it('counts a single matching line variant and shows the page chapter range', async () => {
  renderResult({ items: [itemOf()], matchCountTotal: 1 })

  expect(
    await screen.findByText(
      'Found 1 matching line variant. Showing chapters 1-1',
    ),
  ).toBeVisible()
})

it('marks an inexact line count and further results', async () => {
  renderResult({
    items: [itemOf(), itemOf()],
    matchCountTotal: 2000,
    isMatchCountTotalExact: false,
    hasNextPage: true,
  })

  expect(
    await screen.findByText(
      `Found about ${new Intl.NumberFormat().format(2000)} matching line variants. Showing chapters 1-2; more results are available`,
    ),
  ).toBeVisible()
})

it.each([
  ['Sum', 'Sumerian'],
  ['Lex', 'Lexical'],
])('renders a %s chapter result with its genre label', async (genre, label) => {
  const initial = chapterDisplayFactory.build()
  const chapter = chapterDisplayFactory.build({
    id: { ...initial.id, textId: { ...initial.id.textId, genre } },
    textName: 'Visible chapter',
  })
  renderResult({ items: [itemOf(chapter)], matchCountTotal: 1 })

  expect(await screen.findByText(label)).toBeVisible()
  expect(screen.getByText('Visible chapter')).toBeVisible()
})

it('names the text of a chapter', async () => {
  const chapter = chapterDisplayFactory.build({ textName: 'Poem of Erra' })
  renderResult({ items: [itemOf(chapter)], matchCountTotal: 1 })

  expect(await screen.findByText('Poem of Erra')).toBeVisible()
})

it('renders visible chapter details in query order', async () => {
  const first = chapterDisplayFactory.build({
    textName: 'First visible chapter',
  })
  const second = chapterDisplayFactory.build({
    textName: 'Second visible chapter',
  })
  const chapters = [first, second]
  textService.findChapterDisplay.mockImplementation(
    async (chapterId) =>
      chapters.find((chapter) => chapter.id.name === chapterId.name)!,
  )
  renderResult({
    items: chapters.map((chapter) =>
      corpusQueryItemFactory.build({
        textId: chapter.id.textId,
        stage: chapter.id.stage,
        name: chapter.id.name,
        lines: [0, 1, 2, 3],
        variants: [0, 0, 0, 0],
      }),
    ),
    totalChapters: 2,
    matchCountTotal: 8,
    hasNextPage: false,
  })

  const firstName = await screen.findByText('First visible chapter')
  const secondName = await screen.findByText('Second visible chapter')
  expect([firstName, secondName]).toEqual(
    screen.getAllByText(/^(First|Second) visible chapter$/),
  )
  expect(
    textService.findChapterDisplay.mock.calls.map(([id]) => id.name),
  ).toEqual(chapters.map((chapter) => chapter.id.name))
  const controls = await screen.findAllByRole('button', {
    name: 'Show 1 more match',
  })
  expect(controls).toHaveLength(2)
  expect(controls[0]).not.toHaveAttribute(
    'aria-controls',
    controls[1].getAttribute('aria-controls'),
  )
  const descriptions = screen.getAllByTestId('chapter-match-description')
  const matchRegions = screen.getAllByTestId('chapter-matches')
  chapters.forEach((chapter, index) => {
    expect(controls[index]).toHaveAttribute(
      'aria-describedby',
      descriptions[index].getAttribute('id'),
    )
    expect(controls[index]).toHaveAttribute(
      'aria-controls',
      matchRegions[index].getAttribute('id'),
    )
    expect(descriptions[index]).toHaveTextContent(chapter.id.name)
  })
})

it('leaves out an empty text name', async () => {
  const chapter = chapterDisplayFactory.build({ textName: '' })
  renderResult({ items: [itemOf(chapter)], matchCountTotal: 1 })

  expect(
    await screen.findByRole('link', {
      name: /^(Literature|Divination) > [^>]*$/,
    }),
  ).toBeVisible()
})

it('tells how many more lines matched than are shown', async () => {
  renderResult(
    { items: [itemOf(undefined, [0, 1, 2, 3, 4])], matchCountTotal: 5 },
    { transliteration: 'kur\nra\n' },
  )

  expect(
    await screen.findByRole('button', { name: 'Show 2 more matches' }),
  ).toBeVisible()
  expect(textService.findChapterDisplay).toHaveBeenCalledWith(
    expect.anything(),
    [0, 1, 2],
    [0, 0, 0],
    expect.any(AbortSignal),
  )
})

it('caps the initial detail request for a long multiline query', async () => {
  const lines = Array.from({ length: 20 }, (_unused, index) => index)
  renderResult(
    { items: [itemOf(undefined, lines)], matchCountTotal: 20 },
    { transliteration: 'a\n'.repeat(30) },
  )

  expect(
    await screen.findByRole('button', { name: 'Show 10 more matches' }),
  ).toBeVisible()
  expect(textService.findChapterDisplay).toHaveBeenCalledWith(
    expect.anything(),
    lines.slice(0, 10),
    Array(10).fill(0),
    expect.any(AbortSignal),
  )
})

it('does not fetch a full chapter when a result has no valid match pairs', async () => {
  renderResult({
    items: [itemOf(undefined, [])],
    matchCountTotal: 0,
  })

  expect(
    await screen.findByText(/Matching lines are unavailable for/),
  ).toBeVisible()
  expect(textService.findChapterDisplay).not.toHaveBeenCalled()
})

it('cancels a pending display when the tab is hidden without starting score requests', async () => {
  const chapter = chapterDisplayFactory.build({ textName: 'Delayed chapter' })
  textService.query.mockResolvedValue({
    items: [itemOf(chapter)],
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
