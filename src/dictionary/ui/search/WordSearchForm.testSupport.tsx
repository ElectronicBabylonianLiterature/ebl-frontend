import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import WordSearchForm from 'dictionary/ui/search/WordSearchForm'
import WordService from 'dictionary/application/WordService'
import { WordQuery } from 'dictionary/domain/wordQuery'
import { nominalPatterns } from 'test-support/word-search-fixtures'

export async function renderWordSearchForm(
  query: WordQuery = {},
  patterns = Promise.resolve(nominalPatterns),
): Promise<void> {
  const wordService = {
    nominalPatterns: jest.fn().mockReturnValue(patterns),
  } as unknown as WordService
  render(
    <MemoryRouter>
      <WordSearchForm query={query} wordService={wordService} />
    </MemoryRouter>,
  )
  await screen.findByRole('button', { name: 'Query' })
}
