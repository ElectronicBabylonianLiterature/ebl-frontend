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

test('marks a lemma that is not attested with an asterisk', () => {
  const word = wordFactory.build({
    lemma: ['parāsu'],
    homonym: 'I',
    attested: false,
  })
  render(<WordTitle word={word} />)

  expect(screen.getByText(/^\*parāsu I$/)).toBeInTheDocument()
})

test('shows an attested lemma without an asterisk', () => {
  const word = wordFactory.build({
    lemma: ['parāsu'],
    homonym: 'I',
    attested: true,
  })
  render(<WordTitle word={word} />)

  expect(screen.getByText(/^parāsu I$/)).toBeInTheDocument()
})

test('shows a ghost word in grey with a badge', () => {
  const word = wordFactory.build({
    lemma: ['gumālu'],
    homonym: 'II',
    isGhostWord: true,
  })
  render(<WordTitle word={word} />)

  expect(screen.getByText(/gumālu II/)).toHaveClass('word-entry__ghost-form')
  expect(screen.getByText('ghost word')).toBeInTheDocument()
})

test('shows a real word without the badge', () => {
  render(<WordTitle word={wordFactory.build({ isGhostWord: undefined })} />)

  expect(screen.queryByText('ghost word')).not.toBeInTheDocument()
})
