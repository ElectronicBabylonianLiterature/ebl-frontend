import React from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from 'App'
import { AuthenticationContext } from 'auth/Auth'
import Auth0AuthenticationService from 'auth/Auth0AuthenticationService'
import MemorySession from 'auth/Session'
import {
  createMockAuth0Client,
  unsignedAccessToken,
} from 'auth/react-auth0-spa.testSupport'
import { createFragmentariumSearchHarness } from 'fragmentarium/ui/search/FragmentariumSearch.testSupport'
import Services from 'router/Services'
import { getServices } from 'test-support/appDriverHelpers'

jest.mock(
  'router/router',
  () =>
    function SearchRoute(services: Services) {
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

const permissions = ['read:fragments']
const draft = 'ma i-ra'

function openLibrary() {
  const renewal = Promise.withResolvers<string>()
  const client = createMockAuth0Client()
  client.getTokenSilently.mockReturnValue(renewal.promise)
  const authentication = new Auth0AuthenticationService(client, '/', {
    user: { sub: 'researcher-one' },
    session: new MemorySession(permissions),
    expiresAt: Date.now() + 1000,
  })
  const { fragmentService, ...searchServices } =
    createFragmentariumSearchHarness()
  fragmentService.query
    .mockResolvedValueOnce({ items: [], matchCountTotal: 7 })
    .mockResolvedValueOnce({ items: [], matchCountTotal: 2 })
  const services = { ...getServices(), ...searchServices, fragmentService }
  const viewFor = (auth: Auth0AuthenticationService): JSX.Element => (
    <MemoryRouter>
      <AuthenticationContext.Provider value={auth}>
        <App {...services} />
      </AuthenticationContext.Provider>
    </MemoryRouter>
  )
  const view = render(viewFor(authentication))
  fireEvent.change(screen.getByLabelText('Transliteration'), {
    target: { value: draft },
  })
  return { authentication, renewal, view, viewFor, fragmentService }
}

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

test('retains the Library draft and results after same-subject renewal', async () => {
  const { authentication, renewal, fragmentService } = openLibrary()
  expect(await screen.findByText(/Found 7 matching lines/)).toBeVisible()

  await act(async () => jest.advanceTimersByTime(1000))
  expect(screen.getByLabelText('Transliteration')).toBeDisabled()
  expect(screen.getByLabelText('Transliteration')).toBeVisible()
  expect(screen.getByText(/Search is paused/)).toBeVisible()
  expect(screen.queryByText(/Please log in/)).not.toBeInTheDocument()
  expect(screen.getByText(/Found 7 matching lines/)).toBeVisible()

  await act(async () => {
    renewal.resolve(unsignedAccessToken({ sub: 'researcher-one', permissions }))
    await authentication.getAccessToken()
  })
  expect(screen.getByLabelText('Transliteration')).toHaveValue(draft)
  expect(screen.getByLabelText('Transliteration')).toBeEnabled()
  expect(screen.getByText(/Found 7 matching lines/)).toBeVisible()
  expect(fragmentService.query).toHaveBeenCalledTimes(1)
})

test.each([
  ['an unexpected subject', { sub: 'researcher-two', permissions }],
  ['a missing subject', { permissions }],
])(
  'discards the Library draft when renewal returns %s',
  async (_label, claims) => {
    const { authentication, renewal, view, viewFor } = openLibrary()
    expect(await screen.findByText(/Found 7 matching lines/)).toBeVisible()

    await act(async () => jest.advanceTimersByTime(1000))
    await act(async () => {
      renewal.resolve(unsignedAccessToken(claims))
      await expect(authentication.getAccessToken()).rejects.toThrow(
        'Authentication identity changed',
      )
    })
    expect(screen.queryByLabelText('Transliteration')).not.toBeInTheDocument()
    expect(screen.queryByText(/Found 7 matching lines/)).not.toBeInTheDocument()

    await act(async () => {
      await expect(authentication.getAccessToken()).rejects.toThrow(
        'Authentication identity changed',
      )
    })
    const nextAuthentication = new Auth0AuthenticationService(
      createMockAuth0Client(),
      '/',
      {
        user: { sub: 'researcher-two' },
        session: new MemorySession(permissions),
      },
    )
    view.rerender(viewFor(nextAuthentication))
    expect(await screen.findByLabelText('Transliteration')).toHaveValue('ma')
    expect(await screen.findByText(/Found 2 matching lines/)).toBeVisible()
  },
)
