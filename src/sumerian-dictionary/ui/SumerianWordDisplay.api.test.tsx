import { screen, within } from '@testing-library/react'
import ApiClient from 'http/ApiClient'
import SumerianDictionaryService from 'sumerian-dictionary/application/SumerianDictionaryService'
import SumerianDictionaryRepository from 'sumerian-dictionary/infrastructure/SumerianDictionaryRepository'
import { SumerianWordDto } from 'sumerian-dictionary/infrastructure/sumerianWordDto'
import { fullWordDto } from 'sumerian-dictionary/infrastructure/sumerianWordDtoTestData'
import {
  markupService,
  region,
  renderEntry,
} from 'sumerian-dictionary/ui/SumerianWordDisplay.testSupport'
import { installMockIntersectionObserver } from 'test-support/intersectionObserverMock'
import { waitForSpinnerToBeRemoved } from 'test-support/waitForSpinnerToBeRemoved'

jest.mock('markup/application/MarkupService')

const apiEntry: SumerianWordDto = {
  ...fullWordDto,
  compounds: [
    {
      id: 'o0031475',
      citationForm: 'ĝeš-sar-ra',
      meanings: [
        {
          division: 'A',
          groups: [{ senses: [{ gloss: 'jardin planté' }] }],
        },
      ],
      rendering: { parts: [{ text: 'ĝeš', cuneiform: ['𒄑'] }] },
    },
  ],
}

beforeEach(() => {
  installMockIntersectionObserver()
  markupService.fromString.mockResolvedValue([
    { type: 'StringPart', text: '{ĝeš}sar' },
  ])
})

it('shows an entry of the API through the repository and the adapter', async () => {
  const fetchJson = jest.fn().mockResolvedValue(apiEntry)
  const service = new SumerianDictionaryService(
    new SumerianDictionaryRepository({ fetchJson } as unknown as ApiClient),
  )
  renderEntry(apiEntry._id, service)
  await waitForSpinnerToBeRemoved(screen)
  expect(fetchJson).toHaveBeenCalledWith(
    '/sumerian-words/sux-006390',
    true,
    expect.any(AbortSignal),
  )
  const compounds = region(/^Compounds/)
  const [, row] = within(compounds).getAllByRole('row')
  expect(within(row).getByRole('link', { name: 'ĝeš-sar-ra' })).toHaveAttribute(
    'href',
    '/tools/sumerian-dictionary/o0031475',
  )
  expect(row).toHaveTextContent('ĝeš-sar-rano guide word')
  expect(compounds).toHaveTextContent('Compounds1')
  expect(screen.queryByText(/undefined/)).not.toBeInTheDocument()
})
