import React from 'react'
import { render, screen } from '@testing-library/react'
import ArchivalVersions from 'corpus/ui/ArchivalVersions'

const versions = [
  {
    version: 1,
    date: '2026-12-15',
    url: 'https://example.org/enuma-elish-v1.pdf',
    doi: '10.5282/ebl/l/1/2/v1',
  },
  {
    version: 2,
    date: '2027-03-01',
    url: 'https://example.org/enuma-elish-v2.pdf',
  },
]

function renderVersions(): void {
  render(<ArchivalVersions versions={versions} />)
}

it('lists the newest version first', () => {
  renderVersions()
  const links = screen.getAllByRole('link', { name: /^Version/ })
  expect(links.map((link) => link.textContent)).toEqual([
    'Version 2',
    'Version 1',
  ])
})

it('links each version to its PDF', () => {
  renderVersions()
  expect(screen.getByRole('link', { name: 'Version 1' })).toHaveAttribute(
    'href',
    'https://example.org/enuma-elish-v1.pdf',
  )
})

it('shows the date', () => {
  renderVersions()
  expect(screen.getByText(/15 December 2026/)).toBeVisible()
})

it('links the DOI when there is one', () => {
  renderVersions()
  expect(
    screen.getByRole('link', { name: '10.5282/ebl/l/1/2/v1' }),
  ).toHaveAttribute('href', 'https://doi.org/10.5282/ebl/l/1/2/v1')
  expect(screen.getAllByRole('link')).toHaveLength(3)
})
