import React from 'react'
import { render, screen } from '@testing-library/react'
import WordEtymology from 'dictionary/ui/display/WordEtymology'

const url = 'http://sed-online.ru/words/1'
const reconstructionUrl = 'http://sed-online.ru/reconstructions/489'

test('links the reconstruction and the word', () => {
  render(
    <WordEtymology
      entries={[{ url, level: 'PS', form: '*ʾab-', reconstructionUrl }]}
    />,
  )

  expect(screen.getByText('Proto-Semitic:')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '*ʾab-' })).toHaveAttribute(
    'href',
    reconstructionUrl,
  )
  expect(screen.getByRole('link', { name: 'SED' })).toHaveAttribute('href', url)
})

test('shows a form without a reconstruction as plain text', () => {
  render(<WordEtymology entries={[{ url, level: 'PWS', form: '*x' }]} />)

  expect(screen.getByText('Proto-West Semitic:')).toBeInTheDocument()
  expect(screen.getByText('*x')).toBeInTheDocument()
  expect(screen.getAllByRole('link')).toHaveLength(1)
})

test('shows only the link when there is no form', () => {
  render(<WordEtymology entries={[{ url, level: 'PS' }]} />)

  expect(screen.getByText('Etymology:')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'SED' })).toBeInTheDocument()
})

test('puts entries of the same level on one line', () => {
  render(
    <WordEtymology
      entries={[
        { url, level: 'PS', form: '*a' },
        { url: `${url}2`, level: 'PS', form: '*b' },
        { url: `${url}3`, level: 'Areal', form: '*c' },
      ]}
    />,
  )

  expect(screen.getAllByText(/Semitic:/)).toHaveLength(2)
  expect(screen.getAllByRole('link')).toHaveLength(3)
})
