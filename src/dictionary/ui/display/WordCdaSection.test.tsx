import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import WordCdaSection from 'dictionary/ui/display/WordCdaSection'
import WordService from 'dictionary/application/WordService'
import {
  amplifiedMeaningFactory,
  derivedFactory,
  wordFactory,
} from 'test-support/word-fixtures'

jest.mock('dictionary/application/WordService')
const wordService = new (WordService as jest.Mock<jest.Mocked<WordService>>)()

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
  })
  wordService.findAll.mockResolvedValue([
    wordFactory.build({
      _id: `${derived[0][0].lemma.join(' ')} ${derived[0][0].homonym}`,
      nominalPattern: { pattern: 'pars', ending: 'ūt', checked: true },
    }),
    wordFactory.build({
      _id: `${derived[2][0].lemma.join(' ')} ${derived[2][0].homonym}`,
      nominalPattern: { pattern: '-ūt', checked: false },
    }),
  ])
  render(<WordCdaSection word={word} showCda wordService={wordService} />)

  expect(screen.getByText('Meaning')).toBeInTheDocument()
  expect(screen.getByText('Attested stems')).toBeInTheDocument()
  expect(screen.getByText('Derivatives')).toBeInTheDocument()
  expect(screen.getByText('An addendum')).toBeInTheDocument()
  expect(await screen.findByText('parsūt')).toBeInTheDocument()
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

test('shows only the addenda of a word not in the CDA', () => {
  const word = wordFactory.build({ cdaAddenda: 'Only here' })
  render(
    <WordCdaSection word={word} showCda={false} wordService={wordService} />,
  )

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
  render(<WordCdaSection word={word} showCda wordService={wordService} />)

  expect(screen.queryByText('Meaning')).not.toBeInTheDocument()
  expect(screen.queryByText('Attested stems')).not.toBeInTheDocument()
  expect(screen.queryByText('Derivatives')).not.toBeInTheDocument()
})

test('shows the numbered meanings of a noun under Meaning', () => {
  const word = wordFactory.build({
    meaning: '',
    amplifiedMeanings: [
      amplifiedMeaningFactory.build({
        key: '',
        meaning: '',
        entries: [
          { meaning: 'underground water', vowels: [] },
          { meaning: 'entirety', vowels: [] },
        ],
      }),
    ],
    derived: [],
  })
  render(<WordCdaSection word={word} showCda wordService={wordService} />)

  expect(screen.getByText('Meaning')).toBeInTheDocument()
  expect(screen.getByText('underground water')).toBeInTheDocument()
  expect(screen.getByText('entirety')).toBeInTheDocument()
  expect(screen.queryByText('Attested stems')).not.toBeInTheDocument()
})
