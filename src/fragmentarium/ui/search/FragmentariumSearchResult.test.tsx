import React from 'react'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LocationDisplay from 'test-support/LocationDisplay'
import {
  buildQueryResult,
  renderSearchResult,
} from 'fragmentarium/ui/search/FragmentariumSearchResult.testSupport'

describe('FragmentariumSearchResult pagination', () => {
  it('retries the same page after a search conflict', async () => {
    const query = jest
      .fn()
      .mockRejectedValueOnce(new Error('Search results changed'))
      .mockResolvedValueOnce(buildQueryResult())
    renderSearchResult({
      fragmentService: { query, find: jest.fn(), findThumbnail: jest.fn() },
      pagination: { pageIndex: 1, pageSize: 50 },
    })

    await userEvent.click(await screen.findByRole('button', { name: /retry/i }))
    expect(await screen.findByText('K.1')).toBeInTheDocument()
    expect(query).toHaveBeenCalledTimes(2)
    expect(query.mock.calls[1][0]).toEqual(query.mock.calls[0][0])
    expect(screen.getByText(/Showing documents 51/)).toHaveFocus()
  })

  it('renders the current server page and request range without chunking', async () => {
    const view = renderSearchResult({
      pagination: { pageIndex: 1, pageSize: 50 },
    })

    expect(await screen.findByText('K.1')).toBeInTheDocument()
    expect(screen.getByText(/Showing documents 51-100/)).toBeInTheDocument()
    expect(screen.getAllByText('Page 2')[0]).toBeInTheDocument()
    expect(view.query).toHaveBeenCalledWith({
      number: 'K.1',
      limit: 51,
      offset: 50,
      count: 'exact',
    })
  })

  it('enables Next only when hasNextPage is true and updates the URL', async () => {
    renderSearchResult({
      search: '?number=000123&paginationIndex=0',
      queryResult: buildQueryResult({ hasNextPage: true }),
      leadingContent: <LocationDisplay />,
    })

    await screen.findByText('K.1')
    await userEvent.click(screen.getAllByText('Next')[0])

    expect(screen.getByTestId('location')).toHaveTextContent(
      'number=000123&paginationIndex=1',
    )
  })

  it.each([0, 1, 12, 24])(
    'hides controls for a known-complete first page with %i results',
    async (items) => {
      renderSearchResult({
        queryResult: buildQueryResult({ items, hasNextPage: false }),
      })

      await screen.findByText(new RegExp(`Found ${items} document`))
      expect(screen.queryAllByRole('navigation')).toHaveLength(0)
    },
  )

  it.each([25, 26, 50, 51])(
    'shows controls on the first page with %i results',
    async (items) => {
      renderSearchResult({
        queryResult: buildQueryResult({
          items,
          hasNextPage: items > 50,
        }),
      })

      await screen.findByText('K.1')
      expect(screen.getAllByRole('navigation')).toHaveLength(2)
    },
  )

  it('names the top and bottom pagers distinctly without duplicating ids', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({
        items: 50,
        hasNextPage: true,
        totalDocuments: 237,
      }),
    })

    await screen.findByText('K.1')

    expect(
      screen
        .getAllByRole('navigation')
        .map((landmark) => landmark.getAttribute('aria-label')),
    ).toEqual([
      'Search results pagination, top',
      'Search results pagination, bottom',
    ])

    const controlIds = [
      ...screen.getAllByLabelText('Go to page'),
      ...screen.getAllByLabelText('Results per page'),
    ].map((control) => control.id)

    expect(controlIds).toHaveLength(4)
    expect(new Set(controlIds).size).toEqual(4)
  })

  it('points each pager label at the control in its own pager', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({
        items: 50,
        hasNextPage: true,
        totalDocuments: 237,
      }),
    })

    await screen.findByText('K.1')

    const pagers = screen.getAllByRole('navigation')

    pagers.forEach((pager) => {
      const pageJump = within(pager).getByLabelText('Go to page')
      const pageSize = within(pager).getByLabelText('Results per page')

      expect(within(pager).getByText('Go to page')).toHaveAttribute(
        'for',
        pageJump.id,
      )
      expect(within(pager).getByText('Results per page')).toHaveAttribute(
        'for',
        pageSize.id,
      )
    })
  })

  it('shows controls on a later short page', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({ items: 12, hasNextPage: false }),
      pagination: { pageIndex: 2, pageSize: 50 },
    })

    await screen.findByText('K.1')
    expect(screen.getAllByRole('navigation')).toHaveLength(2)
    expect(screen.getAllByRole('listitem')[0]).not.toHaveClass('disabled')
  })

  it('resolves first-page completeness from the overfetched item without hasNextPage', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({ items: 51, hasNextPage: null }),
    })

    await screen.findByText('K.1')
    expect(screen.getAllByRole('navigation')).toHaveLength(2)
    expect(screen.getByText(/Showing documents 1-50/)).toBeInTheDocument()
    expect(screen.queryByText('K.51')).not.toBeInTheDocument()
  })

  it('reports a short first page as complete without hasNextPage', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({ items: 12, hasNextPage: null }),
    })

    await screen.findByText('K.1')
    expect(screen.getByText('Found 12 documents')).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('keeps a usable Previous control for an empty directly linked page', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({ items: 0, hasNextPage: false }),
      pagination: { pageIndex: 2, pageSize: 50 },
    })

    expect(await screen.findByText('No results on this page')).toBeVisible()
    expect(screen.getAllByRole('listitem')[0]).not.toHaveClass('disabled')
  })

  it('shows a number-format suggestion when no Library results match', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({ items: 0, hasNextPage: false }),
      fragmentQuery: { number: 'K 2' },
    })

    expect(await screen.findByText(/Found 0 documents/)).toBeVisible()
    expect(screen.getByRole('link', { name: 'K.2' })).toHaveAttribute(
      'href',
      '/library/search?number=K.2',
    )
  })
})
