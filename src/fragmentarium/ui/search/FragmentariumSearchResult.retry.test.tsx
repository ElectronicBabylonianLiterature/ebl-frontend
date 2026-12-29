import React from 'react'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from 'http/ApiClient'
import { QueryResult } from 'query/QueryResult'
import LocationDisplay from 'test-support/LocationDisplay'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import {
  buildQueryResult,
  renderSearchResult,
} from 'fragmentarium/ui/search/FragmentariumSearchResult.testSupport'

const conflict = new ApiError(
  'Search results changed. Please retry the search.',
  {},
  409,
)
const lastPage = buildQueryResult({
  items: 1,
  totalDocuments: 51,
  hasNextPage: false,
})

async function retryPage(response: QueryResult | Promise<QueryResult>) {
  const query = jest
    .fn()
    .mockRejectedValueOnce(conflict)
    .mockResolvedValueOnce(response)
  const view = renderSearchResult({
    search: '?number=K.1&paginationIndex=1',
    leadingContent: (
      <>
        <LocationDisplay />
        <input aria-label="Search" />
      </>
    ),
    fragmentService: { query, find: jest.fn(), findThumbnail: jest.fn() },
    pagination: { pageIndex: 1, pageSize: 50 },
  })
  expect(await screen.findByRole('alert')).toHaveTextContent(conflict.message)
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
  return view
}

describe('Library search retry', () => {
  it('requests the same page and focuses the recovered summary', async () => {
    const { query } = await retryPage(lastPage)
    expect(await screen.findByText(/Showing documents 51/)).toHaveFocus()
    expect(query).toHaveBeenCalledTimes(2)
    expect(query.mock.calls[1][0]).toEqual(query.mock.calls[0][0])
  })

  it.each(['success', 'conflict'])(
    'restores focus on a replacement page after %s',
    async (outcome) => {
      const view = await retryPage(
        buildQueryResult({ items: 0, totalDocuments: 1, hasNextPage: false }),
      )
      await waitFor(() => {
        expect(screen.getByTestId('location')).toHaveTextContent(
          'paginationIndex=0',
        )
      })
      if (outcome === 'conflict') {
        view.query.mockRejectedValueOnce(conflict)
      } else {
        view.query.mockResolvedValueOnce(
          buildQueryResult({ items: 1, totalDocuments: 1, hasNextPage: false }),
        )
      }
      view.renderView({ pagination: { pageIndex: 0, pageSize: 50 } })
      const target =
        outcome === 'conflict'
          ? await screen.findByRole('button', { name: 'Retry' })
          : await screen.findByText(/Showing documents 1-1/)
      expect(target).toHaveFocus()
    },
  )

  it('respects focus moved while waiting for the retry', async () => {
    const pending = deferred<QueryResult>()
    await retryPage(pending.promise)
    const field = screen.getByRole('textbox')
    await userEvent.click(field)
    pending.resolve(lastPage)
    await screen.findByText(/Showing documents 51/)
    expect(field).toHaveFocus()
  })

  it('does not transfer retry focus to another search', async () => {
    const view = await retryPage(deferred<QueryResult>().promise)
    view.query.mockResolvedValueOnce(lastPage)
    view.renderView({ fragmentQuery: { number: 'K.2' } })
    expect(await screen.findByText(/Showing documents 51/)).not.toHaveFocus()
  })
})
