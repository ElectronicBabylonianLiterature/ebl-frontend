import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { Switch } from 'router/compat'
import SessionContext from 'auth/SessionContext'
import MemorySession from 'auth/Session'
import FragmentariumRoutes from 'router/fragmentariumRoutes'
import { getServices } from 'test-support/AppDriver'
import LocationDisplay from 'test-support/LocationDisplay'
import { corpusQueryItemFactory } from 'test-support/query-item-factory'
import { CorpusQueryResult } from 'query/QueryResult'

jest.mock('router/head', () => ({
  __esModule: true,
  HeadTagsService: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
}))

jest.mock('common/hooks/useNearViewport', () => ({
  __esModule: true,
  default: () => ({ containerRef: () => undefined, isNearViewport: false }),
}))

it.each([
  { tab: 'Library', hash: '#library', page: 99, offsets: [2475, 25] },
  { tab: 'Corpus', hash: '#corpus', page: 99, offsets: [2475, 25] },
  { tab: 'Library', hash: '#library', page: 1, offsets: [25] },
])(
  'validates Corpus page $page on activation from the $tab deep link',
  async ({ tab, hash, page, offsets }) => {
    const services = getServices()
    jest.spyOn(services.fragmentService, 'query').mockResolvedValue({
      items: [],
      matchCountTotal: 0,
      hasNextPage: false,
    })
    jest.spyOn(services.fragmentService, 'fetchPeriods').mockResolvedValue([])
    jest.spyOn(services.fragmentService, 'fetchGenres').mockResolvedValue([])
    jest
      .spyOn(services.fragmentService, 'fetchProvenances')
      .mockResolvedValue([])
    jest
      .spyOn(services.dossiersService, 'fetchFilteredDossiers')
      .mockResolvedValue([])
    jest.spyOn(services.wordService, 'findAll').mockResolvedValue([])
    const corpusQuery = jest
      .spyOn(services.textService, 'query')
      .mockImplementation(
        async (query): Promise<CorpusQueryResult> => ({
          items:
            query.offset === 25
              ? [corpusQueryItemFactory.build({ lines: [0], variants: [0] })]
              : [],
          totalChapters: 26,
          matchCountTotal: 1,
          hasNextPage: false,
        }),
      )
    render(
      <MemoryRouter
        initialEntries={[
          `/library/search/?transliteration=kur&paginationIndex=0&limit=100&corpusPaginationIndex=${page}&corpusLimit=25${hash}`,
        ]}
      >
        <SessionContext.Provider value={new MemorySession(['read:fragments'])}>
          <LocationDisplay />
          <Switch>
            {FragmentariumRoutes({ ...services, sitemap: false })}
          </Switch>
        </SessionContext.Provider>
      </MemoryRouter>,
    )

    expect(screen.getByRole('tab', { name: tab, selected: true })).toBeVisible()
    if (tab === 'Library') {
      expect(corpusQuery).not.toHaveBeenCalled()
      expect(screen.getByTestId('location')).toHaveTextContent(
        `corpusPaginationIndex=${page}&corpusLimit=25#library`,
      )
      await userEvent.click(screen.getByRole('tab', { name: 'Corpus' }))
    }
    expect(
      await screen.findByText(
        'Found 1 matching line variant in 26 chapters. Showing chapters 26-26 of 26',
      ),
    ).toBeVisible()
    expect(
      screen.getByRole('tab', { name: 'Corpus', selected: true }),
    ).toBeVisible()
    expect(screen.getByTestId('location')).toHaveTextContent(
      'transliteration=kur&paginationIndex=0&limit=100&corpusPaginationIndex=1&corpusLimit=25#corpus',
    )
    expect(corpusQuery.mock.calls.map(([query]) => query.offset)).toEqual(
      offsets,
    )
  },
)
