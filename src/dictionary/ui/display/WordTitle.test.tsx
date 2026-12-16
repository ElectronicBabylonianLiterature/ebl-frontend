import React from 'react'
import { render, screen } from '@testing-library/react'
import WordTitle from 'dictionary/ui/display/WordTitle'
import { wordFactory } from 'test-support/word-fixtures'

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
