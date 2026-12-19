import React from 'react'
import { render, screen, within } from '@testing-library/react'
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
import Word from 'dictionary/domain/Word'
import { DictionaryContext } from 'dictionary/ui/dictionary-context'
import { wordFactory } from 'test-support/word-fixtures'
import { referenceDtoFactory } from 'test-support/bibliography-fixtures'
import { waitForSpinnerToBeRemoved } from 'test-support/waitForSpinnerToBeRemoved'

jest.mock('dictionary/application/WordService')
jest.mock('corpus/application/TextService')
jest.mock('fragmentarium/application/FragmentService')
jest.mock('signs/application/SignService')
jest.mock('dictionary/infrastructure/LadRepository', () => ({
  __esModule: true,
  ladApiUrl: 'https://lad.saw-leipzig.de/api/v1/entries',
  default: class {
    find = (): Promise<never> => new Promise(() => undefined)
  },
}))

const wordService = new (WordService as jest.Mock<jest.Mocked<WordService>>)()
const textService = new (TextService as jest.Mock<jest.Mocked<TextService>>)()
const signService = new (SignService as jest.Mock<jest.Mocked<SignService>>)()
const fragmentService = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()

async function renderWordDisplay(word: Word): Promise<void> {
  wordService.find.mockResolvedValue(word)
  wordService.findAll.mockResolvedValue([])
  signService.search.mockResolvedValue([])
  fragmentService.query.mockResolvedValue({ items: [], matchCountTotal: 0 })
  textService.query.mockResolvedValue({ items: [], matchCountTotal: 0 })
  textService.searchLemma.mockResolvedValue([])
  render(
    <HelmetProvider context={helmetContext}>
      <MemoryRouter>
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
  await waitForSpinnerToBeRemoved(screen)
}

const sectionTitles = [
  'A Concise Dictionary of Akkadian',
  'References',
  'Leipzig Akkadian Dictionary',
  'Supplement to the Akkadian Dictionaries',
  'Digital Akkadian Lexicon',
  'AfO Register',
  'Library Examples',
  'Corpus Examples',
]

test('shows the sections of a word in order, with a navigation', async () => {
  await renderWordDisplay(
    wordFactory.build({
      origin: ['CDA', 'SAD', 'LAD', 'DAL', 'AFO_REGISTER'],
      references: [referenceDtoFactory.build()],
      lad: ['LAD010163'],
      supplementsAkkadianDictionaries: 'SAD text',
      sadLabel: 'SAD 1: B, P (2018) 19',
      dal: [{ id: 'P0344', lemma: 'pašāru', translation: 'to loosen' }],
      akkadischeGlossareUndIndices: [
        { mainWord: 'w', note: 'n', reference: 'r', AfO: 'AfO 50', agiID: '1' },
      ],
    }),
  )

  expect(
    screen
      .getAllByRole('heading', { level: 3 })
      .map((heading) => heading.textContent),
  ).toEqual(sectionTitles)
  expect(
    within(
      screen.getByRole('navigation', { name: 'On this page' }),
    ).getAllByRole('link'),
  ).toHaveLength(sectionTitles.length)
  expect(screen.getByText('SAD 1: B, P (2018) 19')).toBeInTheDocument()
  expect(screen.getByText('LAD010163')).toBeInTheDocument()
})

test('shows the CDA section of a word only in the CDA addenda', async () => {
  await renderWordDisplay(
    wordFactory.build({ origin: 'CDA_ADDENDA', cdaAddenda: 'Addendum' }),
  )

  expect(
    screen.getByRole('heading', { name: 'A Concise Dictionary of Akkadian' }),
  ).toBeInTheDocument()
  expect(
    screen.queryByText('By permission from Harrassowitz'),
  ).not.toBeInTheDocument()
})

test('shows a SAD section without a label', async () => {
  await renderWordDisplay(
    wordFactory.build({ supplementsAkkadianDictionaries: 'SAD text' }),
  )

  expect(screen.getByText('SAD text')).toBeInTheDocument()
})
