import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import WordCdaSection from 'dictionary/ui/display/WordCdaSection'
import {
  amplifiedMeaningFactory,
  derivedFactory,
  wordFactory,
} from 'test-support/word-fixtures'

const derived = [
  derivedFactory.buildList(1),
  derivedFactory.buildList(1),
  derivedFactory.buildList(1),
]

test('shows meaning, stems, derivatives with patterns and addenda', async () => {
  const word = wordFactory.build({
    _id: 'parāsu I',
    derived,
    amplifiedMeanings: amplifiedMeaningFactory.buildList(2),
    cdaAddenda: 'An addendum',
    derivedPatterns: [
      { group: 0, pattern: 'pars', ending: 'ūt', checked: true },
      { group: 2, pattern: '-ūt', checked: false },
    ],
  })
  render(<WordCdaSection word={word} showCda />)

  expect(screen.getByText('Meaning')).toBeInTheDocument()
  expect(screen.getByText('Attested stems')).toBeInTheDocument()
  expect(screen.getByText('Derivatives')).toBeInTheDocument()
  expect(screen.getByText('An addendum')).toBeInTheDocument()
  expect(screen.getByText('parsūt')).toBeInTheDocument()
  expect(
    screen.getByText(
      (_content, element) => element?.textContent === 'Pattern: -ūt?',
    ),
  ).toHaveClass('word-entry__gag--unchecked')

  await userEvent.hover(screen.getByText('parsūt'))
  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    /GAG § 55 b, no. 1 a · .*-ūt: GAG § 56/,
  )
})

test('marks an unchecked pattern', async () => {
  const word = wordFactory.build({
    derived,
    derivedPatterns: [{ group: 1, pattern: 'unknown', checked: false }],
  })
  render(<WordCdaSection word={word} showCda />)

  await userEvent.hover(screen.getByText('unknown'))
  expect(await screen.findByRole('tooltip')).toHaveTextContent(
    'Automatic label, not yet checked.',
  )
})

test('shows only the addenda of a word not in the CDA', () => {
  const word = wordFactory.build({ cdaAddenda: 'Only here' })
  render(<WordCdaSection word={word} showCda={false} />)

  expect(screen.getByText('Only here')).toBeInTheDocument()
  expect(screen.queryByText('Meaning')).not.toBeInTheDocument()
})

test('leaves out empty subsections', () => {
  const word = wordFactory.build({
    meaning: '',
    amplifiedMeanings: [],
    derived: [],
    cdaAddenda: '',
  })
  render(<WordCdaSection word={word} showCda />)

  expect(screen.queryByText('Meaning')).not.toBeInTheDocument()
  expect(screen.queryByText('Attested stems')).not.toBeInTheDocument()
  expect(screen.queryByText('Derivatives')).not.toBeInTheDocument()
})
