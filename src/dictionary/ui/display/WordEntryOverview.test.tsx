import React from 'react'
import { render, screen } from '@testing-library/react'
import WordEntryOverview from 'dictionary/ui/display/WordEntryOverview'
import WordCorpusLinks, {
  hasCorpusLinks,
} from 'dictionary/ui/display/WordCorpusLinks'
import { formFactory, wordFactory } from 'test-support/word-fixtures'

const corpusLinks = {
  dapca: true,
  archibab: [{ lemma: 'šakānum', meaning: 'placer' }],
  oracc: [{ id: 'x001', citationForm: 'šakānu', guideWord: 'put' }],
}

test('shows badges, forms with sources, ghost forms and corpus links', () => {
  const word = wordFactory.build({
    _id: 'šakānu I',
    origin: ['LAD', 'CDA'],
    isGhostWord: true,
    forms: [
      formFactory.build({ lemma: ['šakānum'], origin: ['SAD', 'CDA'] }),
      formFactory.build({ lemma: ['šaknu'], isGhostWord: true }),
    ],
    roots: ['škn'],
    corpusLinks,
    derivedFrom: undefined,
  })
  render(<WordEntryOverview word={word} />)

  expect(
    screen.getAllByText(/CDA|LAD/).map((element) => element.textContent),
  ).toEqual(['CDA', 'CDA'])
  expect(screen.getByText('SAD')).toHaveAttribute(
    'title',
    'Supplement to the Akkadian Dictionaries',
  )
  expect(screen.getByText('ghost')).toBeInTheDocument()
  expect(screen.getByText(/Ghost word/)).toBeInTheDocument()
  expect(screen.getByText('Roots:')).toBeInTheDocument()
  expect(screen.getByText('Look up in')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'DAPCA' })).toHaveAttribute(
    'href',
    'https://dapca.cnr.it/lemma/ebl/%C5%A1ak%C4%81nu%20I',
  )
  expect(
    screen.getByRole('link', { name: /ARCHIBAB šakānum “placer”/ }),
  ).toBeInTheDocument()
  expect(
    screen.getByRole('link', { name: /Oracc šakānu “put”/ }),
  ).toBeInTheDocument()
})

test('leaves out what a word does not have', () => {
  const word = wordFactory.build({
    forms: [],
    logograms: [],
    derivedFrom: undefined,
    roots: undefined,
  })
  render(<WordEntryOverview word={word} />)

  expect(screen.queryByText('Other forms:')).not.toBeInTheDocument()
  expect(screen.queryByText('Logograms:')).not.toBeInTheDocument()
  expect(screen.queryByText('Derived from:')).not.toBeInTheDocument()
  expect(screen.queryByText('Roots:')).not.toBeInTheDocument()
  expect(screen.queryByText('Look up in')).not.toBeInTheDocument()
  expect(screen.queryByText(/New in eBL/)).not.toBeInTheDocument()
})

test('says which source created a new word', () => {
  const word = wordFactory.build({
    derivedFrom: undefined,
    createdFrom: { source: 'SAD', note: 'Linked to *LAD010968*.' },
  })
  render(<WordEntryOverview word={word} />)

  expect(screen.getByRole('note')).toHaveTextContent(
    'New in eBL. Created from Supplement to the Akkadian Dictionaries.',
  )
  expect(screen.getByText('LAD010968')).toBeInTheDocument()
})

test('a creation notice without a note', () => {
  const word = wordFactory.build({
    derivedFrom: undefined,
    createdFrom: { source: 'DAL' },
  })
  render(<WordEntryOverview word={word} />)

  expect(screen.getByRole('note')).toHaveTextContent(
    'New in eBL. Created from Digital Akkadian Lexicon.',
  )
})

test.each([
  [undefined, false],
  [{}, false],
  [{ dapca: false, archibab: [], oracc: [] }, false],
  [{ dapca: true }, true],
  [{ archibab: corpusLinks.archibab }, true],
  [{ oracc: corpusLinks.oracc }, true],
])('hasCorpusLinks %p', (links, expected) => {
  expect(hasCorpusLinks(links)).toBe(expected)
})

test('shows only the corpora a word is linked to', () => {
  render(
    <WordCorpusLinks wordId="abu I" links={{ oracc: corpusLinks.oracc }} />,
  )

  expect(screen.queryByRole('link', { name: 'DAPCA' })).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Oracc/ })).toBeInTheDocument()
})

test('shows the DAPCA link alone', () => {
  render(<WordCorpusLinks wordId="abu I" links={{ dapca: true }} />)

  expect(screen.getByRole('link', { name: 'DAPCA' })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Oracc/ })).not.toBeInTheDocument()
})

test('links to the LAD entry of a word without corpus links', () => {
  const word = wordFactory.build({
    origin: ['LAD'],
    lad: [{ id: 'LAD010163', lemma: 'pašāru', meaning: 'to release' }],
    derivedFrom: undefined,
  })
  render(<WordEntryOverview word={word} />)

  const link = screen.getByRole('link', { name: 'LAD pašāru “to release”' })
  expect(link).toHaveAttribute(
    'href',
    'https://lad.saw-leipzig.de/entry/LAD010163',
  )
  expect(link).toHaveAttribute(
    'title',
    'Leipzig Akkadian Dictionary: LAD010163 (CC BY-NC-ND 4.0)',
  )
  expect(
    screen.queryByRole('group', { name: 'Sources of this entry' }),
  ).not.toBeInTheDocument()
})

test('shows the headword and meaning of every LAD entry', () => {
  render(
    <WordCorpusLinks
      wordId="nagbu I"
      ladEntries={[
        {
          id: 'LAD009131',
          lemma: 'nagbu I',
          meaning: 'underground water, spring',
        },
        { id: 'LAD009132', lemma: 'nagbu II', meaning: '' },
      ]}
    />,
  )

  expect(
    screen.getAllByRole('link').map((element) => element.textContent),
  ).toEqual(['LADnagbu I “underground water, spring”', 'LADnagbu II'])
  expect(
    screen.getAllByText('nagbu').map((element) => element.tagName),
  ).toEqual(['EM', 'EM'])
})
