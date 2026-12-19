import { screen } from '@testing-library/react'
import WordService from 'dictionary/application/WordService'
import TextService from 'corpus/application/TextService'
import SignService from 'signs/application/SignService'
import FragmentService from 'fragmentarium/application/FragmentService'
import Word from 'dictionary/domain/Word'
import { wordFactory } from 'test-support/word-fixtures'
import { waitForSpinnerToBeRemoved } from 'test-support/waitForSpinnerToBeRemoved'

import {
  renderWordDisplay as renderWordDisplayOf,
  stubWordDisplayServices,
} from 'test-support/renderWordDisplay'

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
const services = { wordService, textService, signService, fragmentService }

function renderWordDisplay(word: Word): void {
  stubWordDisplayServices(services, word)
  renderWordDisplayOf(services, word._id)
}

test('leaves out the dictionary sections of a word without dictionary entries', async () => {
  renderWordDisplay(
    wordFactory.build({
      origin: 'EBL',
      cdaAddenda: undefined,
      supplementsAkkadianDictionaries: undefined,
      akkadischeGlossareUndIndices: undefined,
    }),
  )
  await screen.findByRole('heading', { name: 'Corpus Examples' })
  await waitForSpinnerToBeRemoved(screen)

  expect(
    screen.queryByRole('heading', { name: 'A Concise Dictionary of Akkadian' }),
  ).not.toBeInTheDocument()
  expect(
    screen.queryByText(/By permission from Harrassowitz/),
  ).not.toBeInTheDocument()
  expect(
    screen.queryByText(/By permission from the authors/),
  ).not.toBeInTheDocument()
  expect(screen.queryByText(/CC BY-ND 3.0/)).not.toBeInTheDocument()
})

test('leaves out the AfO Register section for a word without AGI entries', async () => {
  renderWordDisplay(
    wordFactory.build({ akkadischeGlossareUndIndices: undefined }),
  )
  await screen.findByRole('heading', { name: 'Corpus Examples' })
  await waitForSpinnerToBeRemoved(screen)

  expect(
    screen.queryByRole('heading', {
      name: 'AfO Register (Akkadische Glossare und Indizes)',
    }),
  ).not.toBeInTheDocument()
})
