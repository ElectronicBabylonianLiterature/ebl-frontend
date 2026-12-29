import React from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from 'App'
import { AuthenticationContext } from 'auth/Auth'
import Auth0AuthenticationService from 'auth/Auth0AuthenticationService'
import MemorySession, { renewingSession, Session } from 'auth/Session'
import {
  createMockAuth0Client,
  unsignedAccessToken,
} from 'auth/react-auth0-spa.testSupport'
import {
  createFragmentariumSearchHarness,
  FragmentariumSearchHarness,
} from 'fragmentarium/ui/search/FragmentariumSearch.testSupport'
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

type LibraryView = Pick<
  FragmentariumSearchHarness,
  'fragmentService' | 'textService'
> & {
  authentication: Auth0AuthenticationService
  renewal: PromiseWithResolvers<string>
  resolveRenewal: (scopes?: string[]) => Promise<void>
  view: ReturnType<typeof render>
  viewFor: (auth: Auth0AuthenticationService) => JSX.Element
}

function openLibrary(
  session: Session = new MemorySession(permissions),
): LibraryView {
  const renewal = Promise.withResolvers<string>()
  const client = createMockAuth0Client()
  client.getTokenSilently.mockReturnValue(renewal.promise)
  const authentication = new Auth0AuthenticationService(client, '/', {
    user: { sub: 'researcher-one' },
    session,
    expiresAt: session === renewingSession ? undefined : Date.now() + 1000,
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
  const pending =
    session === renewingSession ? authentication.getAccessToken() : undefined
  const view = render(viewFor(authentication))
  if (session.isAllowedToReadFragments()) {
    fireEvent.change(screen.getByLabelText('Transliteration'), {
      target: { value: draft },
    })
  }
  async function resolveRenewal(scopes: string[] = permissions): Promise<void> {
    await act(async () => {
      renewal.resolve(
        unsignedAccessToken({ sub: 'researcher-one', permissions: scopes }),
      )
      await (pending ?? authentication.getAccessToken())
    })
  }
  return {
    authentication,
    renewal,
    resolveRenewal,
    view,
    viewFor,
    fragmentService,
    textService: searchServices.textService,
  }
}

beforeEach(() => jest.useFakeTimers())
afterEach(() => jest.useRealTimers())

function expectRestoringLibrary(): void {
  const library = within(screen.getByRole('main'))
  expect(screen.getByRole('status')).toHaveTextContent(/Restoring access/)
  expect(
    library.getByText(/Waiting for access to Library search/),
  ).toBeVisible()
  expect(library.queryByText(/Please log in/)).not.toBeInTheDocument()
  expect(library.queryByLabelText('Transliteration')).not.toBeInTheDocument()
  expect(
    library.queryByRole('tablist', { hidden: true }),
  ).not.toBeInTheDocument()
}

async function resolveFirstMount(
  scopes: string[],
): Promise<FragmentariumSearchHarness['fragmentService']> {
  const { resolveRenewal, fragmentService, textService } =
    openLibrary(renewingSession)
  expectRestoringLibrary()
  expect(fragmentService.query).not.toHaveBeenCalled()
  expect(fragmentService.fetchPeriods).not.toHaveBeenCalled()

  await resolveRenewal(scopes)
  expect(screen.queryByText(/Restoring access/)).not.toBeInTheDocument()
  expect(textService.query).not.toHaveBeenCalled()
  return fragmentService
}

test('opens Library search only after renewal grants access', async (): Promise<void> => {
  const fragmentService = await resolveFirstMount(permissions)
  expect(await screen.findByText(/Found 7 matching lines/)).toBeVisible()
  expect(screen.getByLabelText('Transliteration')).toBeEnabled()
  expect(fragmentService.query).toHaveBeenCalledTimes(1)
})

test('keeps Library search private when renewal denies access', async (): Promise<void> => {
  const fragmentService = await resolveFirstMount([])
  expect(screen.getByText(/Please log in to browse the Library/)).toBeVisible()
  expect(screen.queryByLabelText('Transliteration')).not.toBeInTheDocument()
  expect(fragmentService.query).not.toHaveBeenCalled()
})

test('remounting during renewal hides the prior Library draft and results', async (): Promise<void> => {
  const { authentication, resolveRenewal, fragmentService, view, viewFor } =
    openLibrary()
  expect(await screen.findByText(/Found 7 matching lines/)).toBeVisible()
  await act(async () => jest.advanceTimersByTime(1000))
  expect(screen.getByLabelText('Transliteration')).toHaveValue(draft)

  view.unmount()
  render(viewFor(authentication))
  expectRestoringLibrary()
  expect(screen.queryByText(/Found 7 matching lines/)).not.toBeInTheDocument()
  expect(fragmentService.query).toHaveBeenCalledTimes(1)

  await resolveRenewal()
  expect(await screen.findByText(/Found 2 matching lines/)).toBeVisible()
  expect(screen.getByLabelText('Transliteration')).toHaveValue('ma')
  expect(fragmentService.query).toHaveBeenCalledTimes(2)
})

test('retains the Library draft and results after same-subject renewal', async () => {
  const { resolveRenewal, fragmentService } = openLibrary()
  expect(await screen.findByText(/Found 7 matching lines/)).toBeVisible()

  await act(async () => jest.advanceTimersByTime(1000))
  expect(screen.getByLabelText('Transliteration')).toBeDisabled()
  expect(screen.getByLabelText('Transliteration')).toBeVisible()
  expect(screen.getByText(/Search is paused/)).toBeVisible()
  expect(screen.queryByText(/Please log in/)).not.toBeInTheDocument()
  expect(screen.getByText(/Found 7 matching lines/)).toBeVisible()

  await resolveRenewal()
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
