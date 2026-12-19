import React from 'react'
import { render, screen } from '@testing-library/react'
import WordDerivedGroups from 'dictionary/ui/display/WordDerivedGroups'
import WordService from 'dictionary/application/WordService'
import { derivedFactory, wordFactory } from 'test-support/word-fixtures'

jest.mock('dictionary/application/WordService')
const wordService = new (WordService as jest.Mock<jest.Mocked<WordService>>)()

const group = [
  derivedFactory.build({ lemma: ['tarāmu'], homonym: 'I', notes: [] }),
  derivedFactory.build({ lemma: ['tartāmū'], homonym: 'I', notes: [] }),
  derivedFactory.build({
    lemma: ['rīmu'],
    homonym: 'I',
    notes: [],
    isNew: true,
  }),
]

test('each derived word shows its guide word and its own pattern', async () => {
  wordService.findAll.mockResolvedValue([
    wordFactory.build({
      _id: 'tarāmu I',
      guideWord: 'love',
      nominalPattern: { pattern: 'taprās' },
    }),
    wordFactory.build({
      _id: 'tartāmū I',
      guideWord: 'mutual love',
      nominalPattern: { pattern: 'taptars' },
    }),
  ])
  render(
    <WordDerivedGroups
      wordId="râmu II"
      derived={[group]}
      wordService={wordService}
    />,
  )

  expect(await screen.findByText('taptars')).toBeInTheDocument()
  expect(wordService.findAll).toHaveBeenCalledWith(
    ['tarāmu I', 'tartāmū I', 'rīmu I'],
    expect.any(AbortSignal),
  )
  expect(screen.getByRole('listitem')).toHaveTextContent(
    'tarāmu I “love”Pattern: taprās, tartāmū I “mutual love”Pattern: taptars, rīmu Inew',
  )
  expect(screen.getByText('new')).toHaveAttribute(
    'title',
    'Not listed in the printed CDA',
  )
})

test('shows the list when the words cannot be fetched', () => {
  wordService.findAll.mockRejectedValue(new Error('not found'))
  render(
    <WordDerivedGroups
      wordId="râmu II"
      derived={[group]}
      wordService={wordService}
    />,
  )

  expect(screen.queryByText(/Pattern:/)).not.toBeInTheDocument()
  expect(screen.getByRole('listitem')).toHaveTextContent(
    'tarāmu I, tartāmū I, rīmu Inew',
  )
})
