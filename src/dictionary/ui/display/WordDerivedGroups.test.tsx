import React from 'react'
import { render, screen } from '@testing-library/react'
import WordDerivedGroups from 'dictionary/ui/display/WordDerivedGroups'
import { derivedFactory } from 'test-support/word-fixtures'

const group = [
  derivedFactory.build({ lemma: ['tarāmu'], homonym: 'I', notes: [] }),
  derivedFactory.build({ lemma: ['tartāmū'], homonym: 'I', notes: [] }),
  derivedFactory.build({ lemma: ['rīmu'], homonym: 'I', notes: [] }),
]

test('a word with its own pattern shows it after the word', () => {
  render(
    <WordDerivedGroups
      wordId="râmu II"
      derived={[group]}
      derivedPatterns={[
        {
          group: 0,
          pattern: 'taprās',
          words: [{ wordId: 'tartāmū I', pattern: 'taptars' }],
        },
      ]}
    />,
  )

  const item = screen.getByRole('listitem')
  expect(item).toHaveTextContent(
    'Pattern: taprāstarāmu I, tartāmū IPattern: taptars, rīmu I',
  )
})

test('a group without a label shows no word labels', () => {
  render(<WordDerivedGroups wordId="râmu II" derived={[group]} />)

  expect(screen.queryByText(/Pattern:/)).not.toBeInTheDocument()
  expect(screen.getByRole('listitem')).toHaveTextContent(
    'tarāmu I, tartāmū I, rīmu I',
  )
})
