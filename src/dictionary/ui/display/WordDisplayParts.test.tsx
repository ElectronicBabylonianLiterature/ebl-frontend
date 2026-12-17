import React from 'react'
import { render, screen } from '@testing-library/react'
import {
  AmplifiedMeaningsDetails,
  JoinMarkdown,
  OtherForm,
} from 'dictionary/ui/display/WordDisplayParts'
import { amplifiedMeaningFactory } from 'test-support/word-fixtures'

test.each([
  [true, /^before ?lemma after more$/],
  [false, /^before ?lemma\* after more$/],
])('OtherForm attested %s', (attested, text) => {
  const { container } = render(
    <OtherForm
      attested={attested}
      lemma={['lemma']}
      notes={['before', 'after', 'more']}
    />,
  )

  expect(container).toHaveTextContent(text)
})

test('JoinMarkdown separates all but the last element', () => {
  const { container } = render(
    <JoinMarkdown separator="|" listOfMarkdown={['a', 'b', 'c']} />,
  )

  expect(container).toHaveTextContent(/^a\|b\|c$/)
})

test('AmplifiedMeaningsDetails gives every stem entry its own id', () => {
  render(
    <AmplifiedMeaningsDetails
      amplifiedMeanings={amplifiedMeaningFactory.buildList(2)}
    />,
  )

  expect(screen.getAllByRole('listitem').map((item) => item.id)).toEqual([
    'attested-stem-0-0',
    'attested-stem-0-1',
    'attested-stem-1-0',
    'attested-stem-1-1',
  ])
})
