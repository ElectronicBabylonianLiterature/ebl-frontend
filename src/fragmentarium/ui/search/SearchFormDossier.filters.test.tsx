import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import userEvent from '@testing-library/user-event'
import SearchFormDossier from 'fragmentarium/ui/search/SearchFormDossier'
import { DossierRecordSuggestion } from 'dossiers/domain/DossierRecord'
import {
  mockSuggestionDto,
  setupDossierMocks,
} from 'fragmentarium/ui/search/SearchFormDossier.testSupport'

const debouncedSearch = { timeout: 5000 }

describe('SearchFormDossier filters', () => {
  const { mockSearchSuggestions, mockOnChange } = setupDossierMocks()

  it('passes filters to searchSuggestions', async () => {
    const filters = {
      genre: 'Incantation',
      provenance: 'Babylon',
      scriptPeriod: 'Neo-Babylonian',
    }
    mockSearchSuggestions.mockResolvedValue([
      new DossierRecordSuggestion(mockSuggestionDto),
    ])

    render(
      <SearchFormDossier
        ariaLabel="Dossier Search"
        value={null}
        searchSuggestions={mockSearchSuggestions}
        onChange={mockOnChange}
        filters={filters}
      />,
    )

    const input = screen.getByLabelText('Dossier Search')
    await userEvent.type(input, 'D001')

    await waitFor(() => {
      expect(mockSearchSuggestions).toHaveBeenCalledWith('D001', filters)
    }, debouncedSearch)
  })

  it('reloads suggestions when filters change', async () => {
    const filters1 = { genre: 'Incantation' }
    const filters2 = { genre: 'Prayer' }
    mockSearchSuggestions.mockResolvedValue([
      new DossierRecordSuggestion(mockSuggestionDto),
    ])

    const { rerender } = render(
      <SearchFormDossier
        ariaLabel="Dossier Search"
        value={null}
        searchSuggestions={mockSearchSuggestions}
        onChange={mockOnChange}
        filters={filters1}
      />,
    )

    const input = screen.getByLabelText('Dossier Search')
    await userEvent.type(input, 'D001')

    await waitFor(() => {
      expect(mockSearchSuggestions).toHaveBeenCalledWith('D001', filters1)
    }, debouncedSearch)

    mockSearchSuggestions.mockClear()

    rerender(
      <SearchFormDossier
        ariaLabel="Dossier Search"
        value={null}
        searchSuggestions={mockSearchSuggestions}
        onChange={mockOnChange}
        filters={filters2}
      />,
    )

    await userEvent.type(screen.getByLabelText('Dossier Search'), 'D002')

    await waitFor(() => {
      expect(mockSearchSuggestions).toHaveBeenCalledWith('D002', filters2)
    }, debouncedSearch)
  })

  it('passes filters along with search query', async () => {
    const filters = { provenance: 'Nippur' }
    mockSearchSuggestions.mockResolvedValue([
      new DossierRecordSuggestion(mockSuggestionDto),
    ])

    render(
      <SearchFormDossier
        ariaLabel="Dossier Search"
        value={null}
        searchSuggestions={mockSearchSuggestions}
        onChange={mockOnChange}
        filters={filters}
      />,
    )

    const input = screen.getByLabelText('Dossier Search')
    await userEvent.type(input, 'D001')

    await waitFor(() => {
      expect(mockSearchSuggestions).toHaveBeenCalledWith('D001', filters)
    }, debouncedSearch)
  })

  it('handles undefined filters', async () => {
    mockSearchSuggestions.mockResolvedValue([
      new DossierRecordSuggestion(mockSuggestionDto),
    ])

    render(
      <SearchFormDossier
        ariaLabel="Dossier Search"
        value={null}
        searchSuggestions={mockSearchSuggestions}
        onChange={mockOnChange}
        filters={undefined}
      />,
    )

    const input = screen.getByLabelText('Dossier Search')
    await userEvent.type(input, 'D001')

    await waitFor(() => {
      expect(mockSearchSuggestions).toHaveBeenCalledWith('D001', undefined)
    }, debouncedSearch)
  })
})
