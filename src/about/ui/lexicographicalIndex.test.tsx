import React from 'react'
import { render, screen, within } from '@testing-library/react'
import AboutLexicographicalIndex from 'about/ui/lexicographicalIndex'
import { indexedAuthors } from 'about/ui/indexedAuthors'

function sortKey(author: string): string {
  return author.replace(/^(van|von) /, '')
}

test('has the anchor that word entries link to', () => {
  render(<AboutLexicographicalIndex />)

  expect(
    screen.getByRole('heading', { name: 'VI. Akkadian Lexicographical Index' }),
  ).toHaveAttribute('id', 'lexicographical-index')
})

test('lists every indexed author', () => {
  render(<AboutLexicographicalIndex />)

  expect(
    within(screen.getByRole('list', { name: 'Indexed authors' }))
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual(indexedAuthors)
})

test('indexed authors are unique and in alphabetical order', () => {
  expect(new Set(indexedAuthors).size).toEqual(indexedAuthors.length)
  expect(
    [...indexedAuthors].sort((first, second) =>
      sortKey(first).localeCompare(sortKey(second), 'en'),
    ),
  ).toEqual(indexedAuthors)
})
