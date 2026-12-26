import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

import SessionContext from 'auth/SessionContext'
import Dictionary from 'dictionary/ui/search/Dictionary'
import WordService from 'dictionary/application/WordService'
import MemorySession from 'auth/Session'
import {
  kingSummary,
  nominalPatterns,
  searchResult,
} from 'test-support/word-search-fixtures'
import { stringify } from 'common/utils/queryString'

jest.mock('dictionary/application/WordService')

const query = {
  word: 'lemma',
  meaning: 'some meaning',
  root: 'lmm',
  vowelClass: ['a/a'],
}

const result = searchResult([kingSummary])
const wordService = new (WordService as jest.Mock<jest.Mocked<WordService>>)()
let session: MemorySession

beforeEach(() => {
  wordService.nominalPatterns.mockResolvedValue(nominalPatterns)
})

describe('Searching for word', () => {
  beforeEach(() => {
    session = new MemorySession(['read:words'])
    wordService.search.mockResolvedValue(result)
  })

  it('displays result on successfull query', async () => {
    await renderDictionary(`/dictionary?${stringify(query)}`)
    expect(await screen.findByText('“king”')).toBeInTheDocument()
    expect(screen.getByLabelText('Word')).toHaveValue('lemma')
    expect(screen.getByLabelText('Meaning')).toHaveValue('some meaning')
    expect(screen.getByLabelText('Root')).toHaveValue('lmm')
    expect(screen.getByRole('checkbox', { name: 'a/a' })).toBeChecked()
  })

  it('displays empty search if no query', async () => {
    await renderDictionary('/dictionary')
    expect(screen.getByLabelText('Word')).toHaveValue('')
    expect(screen.getByLabelText('Meaning')).toHaveValue('')
    expect(screen.getByLabelText('Root')).toHaveValue('')
    expect(screen.getByRole('checkbox', { name: 'a/a' })).not.toBeChecked()
  })

  it('treats keys without values as an empty query', async () => {
    await renderDictionary('/dictionary?word&meaning=&vowelClass')
    await userEvent.type(screen.getByLabelText('Word'), 'lemma')

    expect(screen.getByLabelText('Word')).toHaveValue('lemma')
    expect(screen.getByLabelText('Meaning')).toHaveValue('')
    expect(screen.getByRole('checkbox', { name: 'a/a' })).not.toBeChecked()
    expect(wordService.search).not.toHaveBeenCalled()
  })

  it('does not refetch on rerender when query is unchanged', async () => {
    const path = `/dictionary?${stringify(query)}`
    const view = render(
      <MemoryRouter initialEntries={[path]}>
        <SessionContext.Provider value={session}>
          <Dictionary wordService={wordService} />
        </SessionContext.Provider>
      </MemoryRouter>,
    )

    await screen.findByText('“king”')
    const callsAfterInitialRender = wordService.search.mock.calls.length

    view.rerender(
      <MemoryRouter initialEntries={[path]}>
        <SessionContext.Provider value={session}>
          <Dictionary wordService={wordService} />
        </SessionContext.Provider>
      </MemoryRouter>,
    )

    expect(wordService.search.mock.calls.length).toBe(callsAfterInitialRender)
  })
})

it('follows the address when it changes', async () => {
  session = new MemorySession(['read:words'])
  wordService.search.mockResolvedValue(searchResult([], { properNouns: 2 }))
  await renderDictionary('/dictionary?word=marduk')
  await userEvent.click(
    await screen.findByRole('link', { name: '2 proper nouns also match' }),
  )
  expect(screen.getByRole('checkbox', { name: 'Proper nouns' })).toBeChecked()
  expect(screen.getByLabelText('Word')).toHaveValue('marduk')
})

it('Displays a message if user is not logged in', async () => {
  session = new MemorySession([])
  await renderDictionary('/dictionary', false)
  expect(
    screen.getByText('Please log in to browse the Dictionary.'),
  ).toBeVisible()
})

async function renderDictionary(path: string, hasAccess = true): Promise<void> {
  render(
    <MemoryRouter initialEntries={[path]}>
      <SessionContext.Provider value={session}>
        <Dictionary wordService={wordService} />
      </SessionContext.Provider>
    </MemoryRouter>,
  )
  if (hasAccess) {
    await screen.findByLabelText('Word')
  }
}
