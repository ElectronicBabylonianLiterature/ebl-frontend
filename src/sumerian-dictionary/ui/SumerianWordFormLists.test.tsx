import React from 'react'
import { render, screen } from '@testing-library/react'
import {
  AttestedSpellings,
  formatShare,
} from 'sumerian-dictionary/ui/SumerianWordFormLists'
import { sumerianWordFactory } from 'test-support/sumerian-dictionary-fixtures'

test.each([
  [7441, 96.8, '96.8 %'],
  [1, 0, '<0.1 %'],
  [0, 0, '0 %'],
])('prints %i instances at %f %% as %s', (count, percent, expected) => {
  expect(formatShare(count, percent)).toEqual(expected)
})

test('fills a largest share below 1 % and leaves zero shares empty', () => {
  const word = sumerianWordFactory.build({
    epsd2Forms: [
      { spelling: 'a', count: 2, percent: 0.4, tags: [] },
      { spelling: 'b', count: 1, percent: 0.2, tags: [] },
    ],
  })
  const { container } = render(<AttestedSpellings word={word} />)
  expect(screen.getByText('0.4 %')).toBeInTheDocument()
  expect(container).toContainHTML('<span style="width: 100%;"></span>')
  expect(container).toContainHTML('<span style="width: 50%;"></span>')
})

test('keeps the bars empty when every share is zero', () => {
  const word = sumerianWordFactory.build({
    epsd2Forms: [{ spelling: 'a', count: 0, percent: 0, tags: [] }],
  })
  const { container } = render(<AttestedSpellings word={word} />)
  expect(screen.getByText('0 %')).toBeInTheDocument()
  expect(container).toContainHTML('<span style="width: 0%;"></span>')
})
