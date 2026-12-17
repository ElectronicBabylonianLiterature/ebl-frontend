import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  renderSearchPage,
  sumerianDictionaryService,
} from 'sumerian-dictionary/ui/SumerianDictionarySearch.testSupport'
import {
  sumerianStatisticsFactory,
  sumerianWordSummaryFactory,
} from 'test-support/sumerian-dictionary-fixtures'
import { waitForSpinnerToBeRemoved } from 'test-support/waitForSpinnerToBeRemoved'

jest.mock('sumerian-dictionary/application/SumerianDictionaryService')

beforeEach(() => {
  jest.clearAllMocks()
  sumerianDictionaryService.statistics.mockResolvedValue(
    sumerianStatisticsFactory.build(),
  )
  sumerianDictionaryService.findSummaries.mockResolvedValue([])
})

async function retryAfter(message: string): Promise<void> {
  expect(await screen.findByText(message)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
}

it('retries the statistics after a failure', async () => {
  sumerianDictionaryService.statistics
    .mockRejectedValueOnce(new Error('Statistics unavailable'))
    .mockResolvedValueOnce(sumerianStatisticsFactory.build())
  renderSearchPage()
  await retryAfter('Statistics unavailable')
  expect(
    await screen.findByRole('list', { name: 'Statistics' }),
  ).toBeInTheDocument()
  expect(sumerianDictionaryService.statistics).toHaveBeenCalledTimes(2)
  await waitForSpinnerToBeRemoved(screen)
})

it('retries the selected entries after a failure', async () => {
  sumerianDictionaryService.findSummaries
    .mockRejectedValueOnce(new Error('Entries unavailable'))
    .mockResolvedValueOnce([
      sumerianWordSummaryFactory.build({ citationForm: 'nam-lugal' }),
    ])
  renderSearchPage()
  await retryAfter('Entries unavailable')
  expect(
    await screen.findByRole('link', { name: 'nam-lugal' }),
  ).toBeInTheDocument()
  await waitForSpinnerToBeRemoved(screen)
})

it('leaves out the selected entries heading when there are none', async () => {
  renderSearchPage()
  await waitForSpinnerToBeRemoved(screen)
  expect(sumerianDictionaryService.findSummaries).toHaveBeenCalled()
  expect(screen.queryByText('Selected entries')).not.toBeInTheDocument()
})

it('retries a failed first page of results', async () => {
  sumerianDictionaryService.search
    .mockRejectedValueOnce(new Error('Search unavailable'))
    .mockResolvedValueOnce({
      total: 1,
      entries: [sumerianWordSummaryFactory.build({ citationForm: 'lugal' })],
    })
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  await retryAfter('Search unavailable')
  expect(await screen.findByText('Showing 1 of 1 lemma')).toBeInTheDocument()
  expect(sumerianDictionaryService.search).toHaveBeenCalledTimes(2)
  await waitForSpinnerToBeRemoved(screen)
})

it('runs an identical submission again after a failure', async () => {
  sumerianDictionaryService.search
    .mockRejectedValueOnce(new Error('Search unavailable'))
    .mockResolvedValueOnce({
      total: 1,
      entries: [sumerianWordSummaryFactory.build({ citationForm: 'lugal' })],
    })
  renderSearchPage('/tools/sumerian-dictionary?query=lugal')
  expect(await screen.findByText('Search unavailable')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Search' }))
  expect(await screen.findByText('Showing 1 of 1 lemma')).toBeInTheDocument()
  expect(sumerianDictionaryService.search).toHaveBeenCalledTimes(2)
  await waitForSpinnerToBeRemoved(screen)
})
