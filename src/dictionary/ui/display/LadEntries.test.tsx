import React from 'react'
import { render, screen } from '@testing-library/react'
import LadEntries, { ladEntryUrl } from 'dictionary/ui/display/LadEntries'
import LadRepository, {
  LadEntry,
} from 'dictionary/infrastructure/LadRepository'

const entry: LadEntry = {
  id: 'LAD010163',
  lemma: 'pašāru',
  status: 'imported',
  edition: '0.1',
  header: { pos: { term: 'Verb' }, meaning: { en: 'to release' } },
}

function showEntries(find: LadRepository['find']): LadRepository {
  const ladRepository = { find: jest.fn(find) } as unknown as LadRepository
  render(<LadEntries ladIds={['LAD010163']} ladRepository={ladRepository} />)
  return ladRepository
}

test('shows the LAD entry fetched live', async () => {
  const ladRepository = showEntries(() => Promise.resolve(entry))

  expect(await screen.findByText('pašāru')).toBeInTheDocument()
  expect(screen.getByText('Verb')).toBeInTheDocument()
  expect(screen.getByText('imported')).toBeInTheDocument()
  expect(screen.getByText('ed. 0.1')).toBeInTheDocument()
  expect(screen.getByText('to release')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Open in LAD' })).toHaveAttribute(
    'href',
    'https://lad.saw-leipzig.de/entry/LAD010163',
  )
  expect(ladRepository.find).toHaveBeenCalledWith(
    'LAD010163',
    expect.any(AbortSignal),
  )
})

test('shows an entry without optional header data', async () => {
  showEntries(() => Promise.resolve({ id: 'LAD1', lemma: 'abu' }))

  expect(await screen.findByText('abu')).toBeInTheDocument()
  expect(screen.queryByText(/^ed\./)).not.toBeInTheDocument()
})

test('keeps the link to LAD when the entry cannot be fetched', async () => {
  const ladRepository = showEntries(() => Promise.reject(new Error('down')))

  await screen.findByText('LAD010163')
  expect(ladRepository.find).toHaveBeenCalled()
  expect(screen.getByRole('link', { name: 'Open in LAD' })).toHaveAttribute(
    'href',
    ladEntryUrl('LAD010163'),
  )
  expect(screen.queryByText('Meaning')).not.toBeInTheDocument()
})

test('links to LAD itself, whatever URL the LAD API returns', async () => {
  showEntries(() =>
    Promise.resolve({
      ...entry,
      url: 'https://elsewhere.example/entry',
    } as LadEntry),
  )

  await screen.findByText('pašāru')
  expect(screen.getByRole('link', { name: 'Open in LAD' })).toHaveAttribute(
    'href',
    ladEntryUrl('LAD010163'),
  )
})
