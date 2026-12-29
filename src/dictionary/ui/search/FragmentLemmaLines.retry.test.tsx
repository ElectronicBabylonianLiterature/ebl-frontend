import FragmentService from 'fragmentarium/application/FragmentService'
import WordService from 'dictionary/application/WordService'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from 'http/ApiClient'
import FetchError from 'http/FetchError'
import {
  renderFragmentLemmaLines,
  word,
} from 'dictionary/ui/search/FragmentLemmaLines.testSupport'

jest.mock('fragmentarium/application/FragmentService')
jest.mock('dictionary/application/WordService')

const fragmentService = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()
const wordService = new (WordService as jest.Mock<jest.Mocked<WordService>>)()

describe('Library example retry', () => {
  it('retries a conflict for the same lemma and focuses the refreshed count', async () => {
    fragmentService.query
      .mockRejectedValueOnce(new ApiError('Search results changed', {}, 409))
      .mockResolvedValueOnce({ items: [], matchCountTotal: 0 })
    renderFragmentLemmaLines(fragmentService, wordService)

    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))
    expect(await screen.findByText('0 matches')).toHaveFocus()
    expect(fragmentService.query).toHaveBeenNthCalledWith(2, {
      lemmas: word._id,
      limit: 10,
      count: 'exact',
    })
  })

  it('focuses a permanent error after retry without offering another request', async () => {
    fragmentService.query
      .mockRejectedValueOnce(new FetchError('Failed to fetch'))
      .mockRejectedValueOnce(new ApiError('Access denied', {}, 403))
    renderFragmentLemmaLines(fragmentService, wordService)

    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Access denied')
    expect(screen.getByRole('alert')).toHaveFocus()
    expect(
      screen.queryByRole('button', { name: 'Retry' }),
    ).not.toBeInTheDocument()
  })
})
