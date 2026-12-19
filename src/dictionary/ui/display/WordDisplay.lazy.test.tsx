import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import { helmetContext } from 'router/head'
import SessionContext from 'auth/SessionContext'
import MemorySession from 'auth/Session'
import WordDisplay from 'dictionary/ui/display/WordDisplay'
import WordService from 'dictionary/application/WordService'
import TextService from 'corpus/application/TextService'
import SignService from 'signs/application/SignService'
import FragmentService from 'fragmentarium/application/FragmentService'
import { DictionaryContext } from 'dictionary/ui/dictionary-context'
import { wordFactory } from 'test-support/word-fixtures'
import {
  MockIntersectionObserver,
  observedElementContaining,
  reportIntersectionOf,
} from 'test-support/intersectionObserverMock'

jest.mock('dictionary/application/WordService')
jest.mock('corpus/application/TextService')
jest.mock('fragmentarium/application/FragmentService')
jest.mock('signs/application/SignService')

const wordService = new (WordService as jest.Mock<jest.Mocked<WordService>>)()
const textService = new (TextService as jest.Mock<jest.Mocked<TextService>>)()
const signService = new (SignService as jest.Mock<jest.Mocked<SignService>>)()
const fragmentService = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()

const word = wordFactory.build({ origin: 'EBL' })

const originalIntersectionObserver = window.IntersectionObserver

beforeEach(() => {
  jest.clearAllMocks()
  MockIntersectionObserver.instances = []
  window.IntersectionObserver =
    MockIntersectionObserver as typeof IntersectionObserver
  wordService.find.mockResolvedValue(word)
  wordService.findAll.mockResolvedValue([])
  signService.search.mockResolvedValue([])
  fragmentService.query.mockResolvedValue({ items: [], matchCountTotal: 3 })
  textService.query.mockResolvedValue({ items: [], matchCountTotal: 5 })
  textService.searchLemma.mockResolvedValue([])
})

afterEach(() => {
  window.IntersectionObserver = originalIntersectionObserver
})

async function renderWordDisplay(path = `/dictionary/${word._id}`) {
  render(
    <HelmetProvider context={helmetContext}>
      <MemoryRouter initialEntries={[path]}>
        <SessionContext.Provider value={new MemorySession(['read:words'])}>
          <DictionaryContext.Provider value={wordService}>
            <WordDisplay
              textService={textService}
              wordService={wordService}
              fragmentService={fragmentService}
              signService={signService}
              wordId={word._id}
            />
          </DictionaryContext.Provider>
        </SessionContext.Provider>
      </MemoryRouter>
    </HelmetProvider>,
  )
  await screen.findByRole('heading', { name: 'Corpus Examples' })
}

function scrollNear(placeholderText: string): void {
  reportIntersectionOf(observedElementContaining(placeholderText))
}

it('renders the headings but defers the example requests', async () => {
  await renderWordDisplay()

  expect(
    screen.getByRole('region', { name: 'Library Examples' }),
  ).toHaveAttribute('id', 'library')
  expect(
    screen.getByRole('region', { name: 'Corpus Examples' }),
  ).toHaveAttribute('id', 'corpus')
  expect(
    screen.getByText('Library examples load as you scroll.'),
  ).toBeInTheDocument()
  expect(
    screen.getByText('Corpus examples load as you scroll.'),
  ).toBeInTheDocument()
  expect(fragmentService.query).not.toHaveBeenCalled()
  expect(textService.query).not.toHaveBeenCalled()
  expect(textService.searchLemma).not.toHaveBeenCalled()
})

it('loads the Library examples when their section nears the viewport', async () => {
  await renderWordDisplay()
  scrollNear('Library examples load as you scroll.')

  expect(
    await screen.findByText(/Show all 3 matches in Library search/),
  ).toBeInTheDocument()
  expect(fragmentService.query).toHaveBeenCalledWith(
    expect.objectContaining({ lemmas: word._id }),
  )
  expect(textService.query).not.toHaveBeenCalled()
  expect(textService.searchLemma).not.toHaveBeenCalled()
})

it('loads the Corpus examples and count when their section nears the viewport', async () => {
  await renderWordDisplay()
  scrollNear('Corpus examples load as you scroll.')

  expect(
    await screen.findByText(/Show all 5 matches in Corpus search/),
  ).toBeInTheDocument()
  await waitFor(() =>
    expect(textService.searchLemma).toHaveBeenCalledWith(
      word._id,
      undefined,
      expect.any(AbortSignal),
    ),
  )
  expect(textService.query).toHaveBeenCalledWith(
    { lemmas: word._id },
    expect.any(AbortSignal),
  )
  expect(fragmentService.query).not.toHaveBeenCalled()
})

it.each([
  ['library', '#library'],
  ['Ⅵ', '#Ⅵ'],
  ['Ⅵ', `#${encodeURIComponent('Ⅵ')}`],
])('loads section %s at once when the URL hash is %s', async (_, hash) => {
  await renderWordDisplay(`/dictionary/${word._id}${hash}`)

  await waitFor(() => expect(fragmentService.query).toHaveBeenCalled())
  expect(textService.query).not.toHaveBeenCalled()
})

it.each(['#corpus', '#Ⅶ'])(
  'loads the Corpus section at once when the URL hash is %s',
  async (hash) => {
    await renderWordDisplay(`/dictionary/${word._id}${hash}`)

    await waitFor(() => expect(textService.query).toHaveBeenCalled())
    await waitFor(() => expect(textService.searchLemma).toHaveBeenCalled())
    expect(fragmentService.query).not.toHaveBeenCalled()
  },
)

it('loads no section at once when the URL hash cannot be decoded', async () => {
  await renderWordDisplay(`/dictionary/${word._id}#%E0%A4%A`)

  expect(fragmentService.query).not.toHaveBeenCalled()
  expect(textService.query).not.toHaveBeenCalled()
})
