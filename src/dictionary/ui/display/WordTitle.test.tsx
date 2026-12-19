import React from 'react'
import { render, screen } from '@testing-library/react'
import WordTitle from 'dictionary/ui/display/WordTitle'
import { wordFactory } from 'test-support/word-fixtures'

jest.mock('dictionary/ui/display/WordPronunciation', () => {
  const NoPronunciation = (): JSX.Element => <></>
  return NoPronunciation
})

test('shows the nominal pattern next to the part of speech', () => {
  const word = wordFactory.build({
    _id: 'pišru I',
    pos: ['N'],
    namedEntityTags: [],
    nominalPattern: { pattern: 'pirs', checked: true },
  })
  render(<WordTitle word={word} />)

  expect(screen.getByRole('heading')).toHaveTextContent('(N) Pattern: pirs')
})

test('shows the pattern of a word without a part of speech', () => {
  const word = wordFactory.build({
    pos: [],
    namedEntityTags: [],
    nominalPattern: { pattern: 'parās' },
  })
  render(<WordTitle word={word} />)

  expect(screen.getByRole('heading')).toHaveTextContent('Pattern: parās')
})

test('shows no pattern when the word has none', () => {
  const word = wordFactory.build({
    pos: ['V'],
    namedEntityTags: [],
    nominalPattern: undefined,
  })
  render(<WordTitle word={word} />)

  expect(screen.getByRole('heading')).toHaveTextContent('(V)')
  expect(screen.queryByText(/Pattern:/)).not.toBeInTheDocument()
})
