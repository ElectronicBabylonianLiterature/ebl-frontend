import { screen, within } from '@testing-library/react'
import ApiClient from 'http/ApiClient'
import SumerianDictionaryService from 'sumerian-dictionary/application/SumerianDictionaryService'
import SumerianDictionaryRepository from 'sumerian-dictionary/infrastructure/SumerianDictionaryRepository'
import apiResponse from 'sumerian-dictionary/infrastructure/sumerianWordApiResponse.json'
import {
  markupService,
  region,
  renderEntry,
} from 'sumerian-dictionary/ui/SumerianWordDisplay.testSupport'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import { waitForSpinnerToBeRemoved } from 'test-support/waitForSpinnerToBeRemoved'

jest.mock('markup/application/MarkupService')

function apiService(): {
  service: SumerianDictionaryService
  fetchJson: jest.Mock
} {
  const fetchJson = jest.fn().mockResolvedValue(apiResponse)
  const service = new SumerianDictionaryService(
    new SumerianDictionaryRepository({ fetchJson } as unknown as ApiClient),
  )
  return { service, fetchJson }
}

beforeEach(() => {
  installMockIntersectionObserver()
  markupService.fromString.mockResolvedValue([
    { type: 'StringPart', text: 'lu₂' },
  ])
})

it('keeps every compound field the API serializer sends', async () => {
  const { service } = apiService()
  const word = await service.find(apiResponse._id)
  expect(word.compounds).toEqual(apiResponse.compounds)
  expect(word.nameCompounds).toEqual(apiResponse.nameCompounds)
})

it('shows an entry of the API through the repository and the adapter', async () => {
  const { service, fetchJson } = apiService()
  renderEntry(apiResponse._id, service)
  await waitForSpinnerToBeRemoved(screen)
  expect(fetchJson).toHaveBeenCalledWith(
    '/sumerian-words/complete-word',
    true,
    expect.any(AbortSignal),
  )
  const compounds = region(/^Compounds/)
  const [, row] = within(compounds).getAllByRole('row')
  expect(within(row).getByRole('link', { name: 'lugal-ĝu₁₀' })).toHaveAttribute(
    'href',
    '/tools/sumerian-dictionary/o0000002',
  )
  expect(row).toHaveTextContent('lugal-ĝu₁₀no guide word')
  expect(compounds).toHaveTextContent('Compounds1')
  expect(screen.queryByText(/undefined/)).not.toBeInTheDocument()
})
