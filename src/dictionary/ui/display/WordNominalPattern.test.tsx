import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import WordService from 'dictionary/application/WordService'
import WordNominalPattern, {
  nominalPattern,
} from 'dictionary/ui/display/WordNominalPattern'
import { derivedFactory, wordFactory } from 'test-support/word-fixtures'

jest.mock('dictionary/application/WordService')
const wordService = new (WordService as jest.Mock<jest.Mocked<WordService>>)()

const verbReference = derivedFactory.build({ lemma: ['râmu'], homonym: 'II' })
const tarāmu = derivedFactory.build({ lemma: ['tarāmu'], homonym: 'I' })
const tartāmū = derivedFactory.build({ lemma: ['tartāmū'], homonym: 'I' })
const other = derivedFactory.build({ lemma: ['rīmu'], homonym: 'I' })
const verb = wordFactory.build({
  _id: 'râmu II',
  derived: [[tarāmu, tartāmū, other]],
  derivedPatterns: [
    {
      group: 0,
      pattern: 'taprās',
      checked: false,
      words: [{ wordId: 'tartāmū I', pattern: 'taptars' }],
    },
  ],
})

function renderPattern(wordId: string): void {
  render(
    <WordNominalPattern
      word={wordFactory.build({ _id: wordId })}
      derivedFrom={verbReference}
      wordService={wordService}
    />,
  )
}

test('the first word of a group shows the group label', async () => {
  wordService.find.mockResolvedValue(verb)
  renderPattern('tarāmu I')

  expect(await screen.findByText('Nominal pattern:')).toBeInTheDocument()
  expect(screen.getByText('taprās')).toBeInTheDocument()
  expect(screen.getByText('?')).toBeInTheDocument()
  expect(wordService.find).toHaveBeenCalledWith(
    'râmu II',
    expect.any(AbortSignal),
  )
})

test('another word of the group shows its own label', async () => {
  wordService.find.mockResolvedValue(verb)
  renderPattern('tartāmū I')

  expect(await screen.findByText('taptars')).toBeInTheDocument()
  expect(screen.queryByText('taprās')).not.toBeInTheDocument()
})

test.each([
  ['rīmu I', verb],
  ['šarru I', verb],
  ['tarāmu I', { ...verb, derivedPatterns: undefined }],
])('%s gets no label', (wordId, parent) => {
  expect(nominalPattern(wordId, parent)).toBeUndefined()
})

test('no label before the verb is loaded', () => {
  expect(nominalPattern('tarāmu I', null)).toBeUndefined()
})

test('a failed request shows nothing', async () => {
  wordService.find.mockRejectedValue(new Error('not found'))
  renderPattern('tarāmu I')

  await waitFor(() => expect(wordService.find).toHaveBeenCalled())
  expect(screen.queryByText('Nominal pattern:')).not.toBeInTheDocument()
})
