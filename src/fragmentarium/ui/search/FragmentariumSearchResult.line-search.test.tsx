import { screen } from '@testing-library/react'
import {
  buildQueryResult,
  renderSearchResult,
} from 'fragmentarium/ui/search/FragmentariumSearchResult.testSupport'

describe('FragmentariumSearchResult line-search counts', () => {
  it('labels multiline transliteration windows as passages', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({ items: 1, matchCountTotal: 3 }),
      fragmentQuery: { transliteration: 'ana\nkur\nša' },
    })

    expect(
      await screen.findByText(
        'Found 3 matching passages. Showing documents 1-1',
      ),
    ).toBeVisible()
  })

  it('labels a single lemma with the phrase operator as lines', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({ items: 1, matchCountTotal: 2 }),
      fragmentQuery: { lemmas: 'kur I', lemmaOperator: 'phrase' },
    })

    expect(
      await screen.findByText('Found 2 matching lines. Showing documents 1-1'),
    ).toBeVisible()
  })
  it('labels true multi-lemma phrases as occurrences', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({ items: 1, matchCountTotal: 2 }),
      fragmentQuery: { lemmas: 'kur I+ša I', lemmaOperator: 'phrase' },
    })

    expect(
      await screen.findByText(
        'Found 2 matching occurrences. Showing documents 1-1',
      ),
    ).toBeVisible()
  })

  it('keeps mixed transliteration and multi-lemma queries labeled as lines', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({ items: 1, matchCountTotal: 2 }),
      fragmentQuery: {
        lemmas: 'kur I+ša I',
        lemmaOperator: 'phrase',
        transliteration: 'kur',
      },
    })

    expect(
      await screen.findByText('Found 2 matching lines. Showing documents 1-1'),
    ).toBeVisible()
  })

  it('does not display zero when the total line count is unknown', async () => {
    renderSearchResult({
      queryResult: buildQueryResult({ matchCountTotal: null }),
      fragmentQuery: { transliteration: 'kur' },
    })

    await screen.findByText('K.1')
    expect(screen.queryByText(/0 lines/)).not.toBeInTheDocument()
  })

  it('separates exact line totals from page-size document ranges', async () => {
    const view = renderSearchResult({
      queryResult: {
        ...buildQueryResult({ matchCountTotal: 90, hasNextPage: true }),
        isMatchCountTotalExact: true,
      },
      fragmentQuery: { transliteration: 'kur' },
      pagination: { pageIndex: 0, pageSize: 50 },
    })

    expect(await screen.findByText('K.1')).toBeInTheDocument()
    expect(view.query).toHaveBeenCalledWith(
      {
        transliteration: 'kur',
        limit: 51,
        offset: 0,
        count: 'exact',
      },
      expect.any(AbortSignal),
    )
    expect(
      screen.getByText('Found 90 matching lines. Showing documents 1-50'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/in 50 documents/)).not.toBeInTheDocument()
    expect(screen.queryByText('K.51')).not.toBeInTheDocument()
    expect(
      screen.queryByText(/more results are available/),
    ).not.toBeInTheDocument()
  })

  it('derives Next from overfetched line results when backend metadata is absent', async () => {
    renderSearchResult({
      queryResult: {
        ...buildQueryResult({ items: 51, matchCountTotal: 90 }),
        hasNextPage: null,
        isMatchCountTotalExact: true,
      },
      fragmentQuery: { transliteration: 'kur' },
      pagination: { pageIndex: 0, pageSize: 50 },
    })

    expect(await screen.findByText('K.1')).toBeInTheDocument()
    expect(screen.queryByText('K.51')).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')[2]).not.toHaveClass('disabled')
  })

  it('prefers the overfetched item when backend pagination metadata is false', async () => {
    renderSearchResult({
      queryResult: {
        ...buildQueryResult({ items: 51, matchCountTotal: 90 }),
        hasNextPage: false,
        isMatchCountTotalExact: true,
      },
      fragmentQuery: { transliteration: 'kur' },
      pagination: { pageIndex: 0, pageSize: 50 },
    })

    expect(await screen.findByText('K.1')).toBeInTheDocument()
    expect(screen.queryByText('K.51')).not.toBeInTheDocument()
    expect(screen.getAllByRole('listitem')[2]).not.toHaveClass('disabled')
  })

  it('shows singular approximate line totals on later pages', async () => {
    const view = renderSearchResult({
      queryResult: {
        ...buildQueryResult({
          items: 1,
          matchCountTotal: 1,
          hasNextPage: false,
        }),
        isMatchCountTotalExact: false,
      },
      fragmentQuery: { lemmas: 'kur I' },
      pagination: { pageIndex: 2, pageSize: 25 },
    })

    expect(await screen.findByText('K.1')).toBeInTheDocument()
    expect(view.query).toHaveBeenCalledWith(
      {
        lemmas: 'kur I',
        limit: 26,
        offset: 50,
        count: 'exact',
      },
      expect.any(AbortSignal),
    )
    expect(
      screen.getByText('Found about 1 matching line. Showing documents 51-51'),
    ).toBeInTheDocument()
  })
})
