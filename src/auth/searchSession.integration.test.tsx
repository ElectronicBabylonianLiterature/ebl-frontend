import React from 'react'
import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from 'App'
import { AuthenticationContext } from 'auth/Auth'
import Auth0AuthenticationService from 'auth/Auth0AuthenticationService'
import {
  createMockAuth0Client,
  unsignedAccessToken,
} from 'auth/react-auth0-spa.testSupport'
import Services from 'router/Services'
import { getServices } from 'test-support/appDriverHelpers'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import { QueryResult, CorpusQueryResult } from 'query/QueryResult'
import { word } from 'dictionary/ui/display/WordDisplay.testSupport'
import { HelmetProvider } from 'react-helmet-async'

jest.mock(
  'router/router',
  () =>
    function SearchRoute(services: Services) {
      const { useLocation } = jest.requireActual('react-router-dom')
      if (useLocation().pathname.startsWith('/dictionary/')) {
        const WordDisplay = jest.requireActual(
          'dictionary/ui/display/WordDisplay',
        ).default
        return <WordDisplay {...services} wordId="id" />
      }
      const FragmentariumSearch = jest.requireActual(
        'fragmentarium/ui/search/FragmentariumSearch',
      ).default
      return (
        <FragmentariumSearch
          {...services}
          fragmentQuery={{ transliteration: 'ma' }}
          pagination={{ pageIndex: 0, pageSize: 50 }}
          activeTab="library"
        />
      )
    },
)
jest.mock('fragmentarium/ui/SearchForm', () => ({
  __esModule: true,
  default: () => null,
  isValidNumber: () => true,
}))

test.each([
  [
    'a permission',
    { permissions: ['read:fragments', 'read:SIPPARLIBRARY-fragments'] },
  ],
  [
    'an OAuth scope alongside permissions',
    { permissions: ['read:fragments'], scope: 'read:SIPPARLIBRARY-fragments' },
  ],
] as const)(
  'removing %s on a same-subject silent refresh clears the mounted old summary',
  async (_label, originalClaims) => {
    const client = createMockAuth0Client()
    const auth = new Auth0AuthenticationService(client, '/', true, {
      sub: 'subject',
    })
    client.getTokenSilently.mockResolvedValue(
      unsignedAccessToken({ sub: 'subject', ...originalClaims }),
    )
    await auth.getAccessToken()
    const services = getServices()
    const pending = deferred<QueryResult>()
    const query = jest
      .spyOn(services.fragmentService, 'query')
      .mockResolvedValueOnce({ items: [], matchCountTotal: 7 })
      .mockReturnValueOnce(pending.promise)
    render(
      <MemoryRouter>
        <AuthenticationContext.Provider value={auth}>
          <App {...services} />
        </AuthenticationContext.Provider>
      </MemoryRouter>,
    )
    expect(await screen.findByText(/Found 7 matching lines/)).toBeVisible()
    client.getTokenSilently.mockResolvedValue(
      unsignedAccessToken({ sub: 'subject', permissions: ['read:fragments'] }),
    )
    await act(async () => {
      await auth.getAccessToken()
    })
    expect(screen.queryByText(/Found 7 matching lines/)).not.toBeInTheDocument()
    expect(query).toHaveBeenCalledTimes(2)
    await act(async () => pending.resolve({ items: [], matchCountTotal: 0 }))
    expect(screen.getByText(/Found 0 matching lines/)).toBeVisible()
  },
)

test('dictionary exemplars are replaced on a mixed-claim downgrade while the word remains readable', async () => {
  const client = createMockAuth0Client()
  const auth = new Auth0AuthenticationService(client, '/', true, { sub: 'one' })
  const claims = {
    sub: 'one',
    permissions: ['read:words', 'read:fragments', 'read:texts'],
  }
  client.getTokenSilently
    .mockResolvedValueOnce(
      unsignedAccessToken({ ...claims, scope: 'read:SIPPARLIBRARY-fragments' }),
    )
    .mockResolvedValueOnce(unsignedAccessToken(claims))
  await auth.getAccessToken()
  const services = getServices()
  const library = deferred<QueryResult>()
  const corpus = deferred<CorpusQueryResult>()
  jest.spyOn(services.wordService, 'find').mockResolvedValue(word)
  jest.spyOn(services.signService, 'search').mockResolvedValue([])
  jest.spyOn(services.textService, 'searchLemma').mockResolvedValue([])
  const libraryQuery = jest
    .spyOn(services.fragmentService, 'query')
    .mockResolvedValueOnce({ items: [], matchCountTotal: 79 })
    .mockReturnValueOnce(library.promise)
  const corpusQuery = jest
    .spyOn(services.textService, 'query')
    .mockResolvedValueOnce({ items: [], matchCountTotal: 81 })
    .mockReturnValueOnce(corpus.promise)
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={['/dictionary/id']}>
        <AuthenticationContext.Provider value={auth}>
          <App {...services} />
        </AuthenticationContext.Provider>
      </MemoryRouter>
    </HelmetProvider>,
  )
  expect(
    await screen.findByText('Show all 79 matches in Library search'),
  ).toBeVisible()
  expect(
    await screen.findByText('Show all 81 matches in Corpus search'),
  ).toBeVisible()
  await act(async () => {
    await auth.getAccessToken()
  })
  expect(
    screen.queryByText('Show all 79 matches in Library search'),
  ).not.toBeInTheDocument()
  expect(
    screen.queryByText('Show all 81 matches in Corpus search'),
  ).not.toBeInTheDocument()
  expect(screen.getByText(word.meaning)).toBeVisible()
  expect(libraryQuery).toHaveBeenCalledTimes(2)
  expect(corpusQuery).toHaveBeenCalledTimes(2)
  await act(async () => {
    library.resolve({ items: [], matchCountTotal: 0 })
    corpus.resolve({ items: [], matchCountTotal: 0 })
  })
  expect(screen.getAllByText('0 matches')).toHaveLength(2)
})
