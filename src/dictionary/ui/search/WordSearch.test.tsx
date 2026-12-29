import React from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import SessionContext from 'auth/SessionContext'
import MemorySession from 'auth/Session'
import WordSearch from 'dictionary/ui/search/WordSearch'
import WordService from 'dictionary/application/WordService'
import { WordQuery } from 'dictionary/domain/wordQuery'
import { WordSearchResult } from 'dictionary/domain/wordSearchResult'
import {
  kingSummary,
  newSummary,
  searchResult,
} from 'test-support/word-search-fixtures'

const search = jest.fn()
const signal = expect.any(AbortSignal)

async function renderWordSearch(
  result: WordSearchResult,
  query: WordQuery = { word: 'a' },
  scopes: string[] = [],
): Promise<void> {
  search.mockResolvedValueOnce(result)
  render(
    <MemoryRouter>
      <SessionContext.Provider value={new MemorySession(scopes)}>
        <WordSearch
          query={query}
          wordService={{ search } as unknown as WordService}
        />
      </SessionContext.Provider>
    </MemoryRouter>,
  )
  await screen.findByRole('region', { name: 'Search results' })
}

const item = (index = 0) => screen.getAllByRole('listitem')[index]

beforeEach(() => {
  search.mockReset()
})

it('shows a word with its definition', async () => {
  await renderWordSearch(searchResult([kingSummary]))
  expect(search).toHaveBeenCalledWith({ word: 'a' }, 0, signal)
  expect(screen.getByRole('status')).toHaveTextContent(/^1 word$/)
  expect(screen.getByRole('link', { name: 'šarru' })).toHaveAttribute(
    'href',
    `/dictionary/${encodeURIComponent('šarru I')}`,
  )
  expect(item()).toHaveTextContent('šarru I“king”nounpars')
  expect(item()).toHaveTextContent('CDA: “king” 1. of mātu')
  expect(item()).toHaveTextContent('Related: šarratu I, šarrūtu I')
  expect(item()).toHaveTextContent(
    'also *šarraʾuOB, SB (Mari)CDA, AfO, Index1,234 references',
  )
  expect(within(item()).queryByText('new')).not.toBeInTheDocument()
  expect(
    screen.queryByRole('link', { name: 'Edit šarru I' }),
  ).not.toBeInTheDocument()
})

it('shows a new word, its base word and its label', async () => {
  await renderWordSearch(searchResult([newSummary]))
  expect(item()).toHaveTextContent(
    '*adrūtu I“darkness”nounpars + -ūt?newghost word',
  )
  expect(screen.getByRole('link', { name: '*adrūtu' })).toHaveClass(
    'word-result__lemma--ghost',
  )
  expect(item()).toHaveTextContent('from adru IeBL1 reference')
})

it('does not call proper nouns new', async () => {
  await renderWordSearch(
    searchResult([{ ...newSummary, pos: [], namedEntityTags: ['DN'] }]),
  )
  expect(item()).toHaveTextContent('Divine Name')
  expect(screen.queryByText('new')).not.toBeInTheDocument()
})

it('leaves out empty base words and closing semicolons', async () => {
  await renderWordSearch(
    searchResult([
      {
        ...kingSummary,
        derivedFrom: { lemma: [''], homonym: '', notes: [] },
        definition: { source: 'CDA', text: '"king" jB lex.;' },
      },
    ]),
  )
  expect(item()).not.toHaveTextContent('from')
  expect(item()).toHaveTextContent('“king” jB lex.Related')
})

it('shortens long lists', async () => {
  const names = [...'abcdefghij']
  await renderWordSearch(
    searchResult([
      {
        ...kingSummary,
        forms: names.map((name) => ({ lemma: [name], attested: true })),
        derived: [
          names.map((name) => ({ lemma: [name], homonym: 'I', notes: [] })),
        ],
      },
    ]),
  )
  expect(item()).toHaveTextContent('h I and 2 more')
  expect(item()).toHaveTextContent('also a, b, c …')
})

it('links to the editor for users who may edit', async () => {
  await renderWordSearch(searchResult([kingSummary]), undefined, [
    'write:words',
  ])
  expect(screen.getByRole('link', { name: 'Edit šarru I' })).toHaveAttribute(
    'href',
    `/dictionary/${encodeURIComponent('šarru I')}/edit`,
  )
})

it('loads further words', async () => {
  await renderWordSearch(searchResult([kingSummary], { total: 2 }))
  search.mockRejectedValueOnce(new Error('No connection'))
  await userEvent.click(
    screen.getByRole('button', { name: 'Show 1 more of 1' }),
  )
  expect(await screen.findByText('No connection')).toBeVisible()

  search.mockResolvedValueOnce(searchResult([newSummary], { total: 2 }))
  await userEvent.click(
    screen.getByRole('button', { name: 'Show 1 more of 1' }),
  )
  expect(await screen.findByText('“darkness”')).toBeVisible()
  expect(search).toHaveBeenLastCalledWith({ word: 'a' }, 1, signal)
  expect(screen.queryByText('No connection')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Show/ })).not.toBeInTheDocument()
})

it('offers the proper nouns that also match', async () => {
  await renderWordSearch(searchResult([kingSummary], { properNouns: 24 }))
  const link = screen.getByRole('link', { name: '24 proper nouns also match' })
  expect(link).toHaveAttribute('href', expect.stringMatching(/=PROPER_NOUN/))
  expect(link).toHaveAttribute('href', expect.stringMatching(/word=a/))
})

it('does not offer proper nouns which are already shown', async () => {
  await renderWordSearch(searchResult([kingSummary], { properNouns: 24 }), {
    pos: ['N', 'PROPER_NOUN'],
  })
  expect(screen.queryByText(/also match/)).not.toBeInTheDocument()
})

it('offers the words known only from Ebla that also match', async () => {
  await renderWordSearch(searchResult([kingSummary], { onlyFromEbla: 1 }))
  const link = screen.getByRole('link', {
    name: '1 word known only from Ebla also matches',
  })
  expect(link).toHaveAttribute('href', expect.stringMatching(/period=Ebla&/))
  expect(link).toHaveAttribute('href', expect.stringMatching(/word=a/))
})

it('does not offer words from Ebla which are already shown', async () => {
  await renderWordSearch(searchResult([kingSummary], { onlyFromEbla: 5 }), {
    period: ['Ebla'],
  })
  expect(screen.queryByText(/also match/)).not.toBeInTheDocument()
})

it('says when nothing is found', async () => {
  await renderWordSearch(searchResult([], { properNouns: 1 }), {
    word: 'a',
    source: ['SAD'],
  })
  expect(screen.getByRole('status')).toHaveTextContent(
    'No words found. Try all sources. 1 proper noun also matches',
  )
})

it('opens and closes a long definition', async () => {
  const height = jest
    .spyOn(HTMLElement.prototype, 'scrollHeight', 'get')
    .mockReturnValue(200)
  await renderWordSearch(searchResult([kingSummary]))
  await userEvent.click(screen.getByRole('button', { name: 'Show all' }))
  await userEvent.click(screen.getByRole('button', { name: 'Show less' }))
  expect(screen.getByRole('button', { name: 'Show all' })).toBeVisible()
  height.mockRestore()
})
