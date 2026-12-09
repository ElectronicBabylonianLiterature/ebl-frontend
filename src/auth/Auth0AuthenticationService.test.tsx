import Auth0AuthenticationService, {
  Auth0ClientApi,
} from 'auth/Auth0AuthenticationService'
import MemorySession, { Session, guestSession } from 'auth/Session'
import getSearchCacheScope from 'auth/searchCacheScope'
import { createTextServiceTestContext } from 'corpus/application/TextService.testSupport'
import { User } from 'auth/Auth'
import {
  createMockAuth0Client,
  unsignedAccessToken,
} from 'auth/react-auth0-spa.testSupport'

jest.mock('http/ApiClient')
jest.mock('fragmentarium/application/FragmentService')
jest.mock('dictionary/application/WordService')
jest.mock('bibliography/application/BibliographyService')

describe('Auth0AuthenticationService', () => {
  let mockAuth0Client: jest.Mocked<Auth0ClientApi>
  let authService: Auth0AuthenticationService
  const returnTo = 'http://localhost'
  const testUser: User = { name: 'Test User' }
  const testSession: Session = guestSession

  beforeEach(() => {
    mockAuth0Client = createMockAuth0Client()
  })

  afterEach(() => {
    jest.clearAllMocks()
  })

  function authenticatedService(): Auth0AuthenticationService {
    return new Auth0AuthenticationService(
      mockAuth0Client,
      returnTo,
      true,
      testUser,
      testSession,
    )
  }

  function expectTokenRequestedWithCache(): void {
    expect(mockAuth0Client.getTokenSilently).toHaveBeenCalledWith({
      cacheMode: 'on',
    })
  }

  describe('getAccessToken', () => {
    test('successfully returns access token with cacheMode on', async () => {
      const expectedToken = unsignedAccessToken({
        permissions: ['read:fragments'],
      })
      mockAuth0Client.getTokenSilently.mockResolvedValue(expectedToken)

      authService = authenticatedService()

      const token = await authService.getAccessToken()

      expect(token).toBe(expectedToken)
      expectTokenRequestedWithCache()
      expect(mockAuth0Client.getTokenSilently).toHaveBeenCalledTimes(1)
    })

    test.each([
      ['login is required', 'Login required'],
      ['consent is required', 'Consent required'],
      [
        'error message contains login required substring',
        'Error: Login required. Please authenticate again.',
      ],
      [
        'error message contains consent required substring',
        'Error: Consent required for additional scopes.',
      ],
    ])('throws custom error when %s', async (_case, message) => {
      mockAuth0Client.getTokenSilently.mockRejectedValue(new Error(message))

      authService = authenticatedService()

      await expect(authService.getAccessToken()).rejects.toThrow(
        'Authentication expired. Please log in again.',
      )
      expectTokenRequestedWithCache()
    })

    test.each([
      ['other error types', 'Network failure'],
      ['timeout errors', 'Timeout error'],
    ])('re-throws original error for %s', async (_case, message) => {
      mockAuth0Client.getTokenSilently.mockRejectedValue(new Error(message))

      authService = authenticatedService()

      await expect(authService.getAccessToken()).rejects.toThrow(message)
      expectTokenRequestedWithCache()
    })

    test('handles non-Error objects thrown from auth0Client', async () => {
      const stringError = 'Something went wrong'
      mockAuth0Client.getTokenSilently.mockRejectedValue(stringError)

      authService = authenticatedService()

      await expect(authService.getAccessToken()).rejects.toBe(stringError)
    })

    test('works when user is not authenticated', async () => {
      const expectedToken = 'valid-access-token'
      mockAuth0Client.getTokenSilently.mockResolvedValue(expectedToken)

      authService = new Auth0AuthenticationService(
        mockAuth0Client,
        returnTo,
        false,
        {},
        guestSession,
      )

      const token = await authService.getAccessToken()

      expect(token).toBe(expectedToken)
      expectTokenRequestedWithCache()
    })
  })
})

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
  'removing %s notifies mounted panels and invalidates completed Corpus pages',
  async (_label, originalClaims) => {
    const subject = 'researcher'
    const client = createMockAuth0Client()
    const auth = new Auth0AuthenticationService(client, '/', true, {
      sub: subject,
    })
    client.getTokenSilently.mockResolvedValue(
      unsignedAccessToken({ sub: subject, ...originalClaims }),
    )
    await auth.getAccessToken()
    const { apiClient, createService } = createTextServiceTestContext()
    const service = createService(() => getSearchCacheScope(auth))
    const query = { lemmas: 'ina I' }
    const restricted = { items: [], matchCountTotal: 7 },
      publicOnly = { items: [], matchCountTotal: 2 }
    apiClient.fetchJson
      .mockResolvedValueOnce(restricted)
      .mockResolvedValueOnce(publicOnly)
    const listener = jest.fn()
    const unsubscribe = auth.subscribeSession(listener)
    await expect(service.query(query)).resolves.toBe(restricted)
    await expect(service.query(query)).resolves.toBe(restricted)
    client.getTokenSilently.mockResolvedValue(
      unsignedAccessToken({ sub: subject, permissions: ['read:fragments'] }),
    )
    await auth.getAccessToken()
    expect(listener).toHaveBeenCalledTimes(1)
    await expect(service.query(query)).resolves.toBe(publicOnly)
    expect(apiClient.fetchJson).toHaveBeenCalledTimes(2)
    unsubscribe()
  },
)

test('expires the mounted session and refreshes it without a new API request', async () => {
  jest.useFakeTimers()
  try {
    const client = createMockAuth0Client()
    client.getTokenSilently.mockResolvedValue(
      unsignedAccessToken({ sub: 'one', permissions: ['read:words'] }),
    )
    const auth = new Auth0AuthenticationService(
      client,
      '/',
      true,
      { sub: 'one' },
      new MemorySession(['read:fragments']),
      Date.now() + 1000,
    )
    const listener = jest.fn()
    const unsubscribe = auth.subscribeSession(listener)
    jest.advanceTimersByTime(1000)
    expect(auth.getSession().isAllowedToReadFragments()).toBe(false)
    await auth.getAccessToken()
    expect(auth.getSession().isAllowedToReadWords()).toBe(true)
    expect(client.getTokenSilently).toHaveBeenCalledTimes(1)
    expect(listener).toHaveBeenCalledTimes(2)
    unsubscribe()
  } finally {
    jest.useRealTimers()
  }
})

test('a request registered before a broader token cannot reappear after permissions return to their original value', async () => {
  const subject = 'researcher'
  const client = createMockAuth0Client()
  const auth = new Auth0AuthenticationService(client, '/', true, {
    sub: subject,
  })
  const narrow = unsignedAccessToken({
    sub: subject,
    permissions: ['read:fragments'],
  })
  const wider = unsignedAccessToken({
    sub: subject,
    permissions: ['read:fragments'],
    scope: 'read:SIPPARLIBRARY-fragments',
  })
  client.getTokenSilently
    .mockResolvedValueOnce(narrow)
    .mockResolvedValueOnce(wider)
    .mockResolvedValue(narrow)
  await auth.getAccessToken()
  const { apiClient, createService } = createTextServiceTestContext()
  const service = createService(() => getSearchCacheScope(auth))
  const query = { lemmas: 'ina I' }
  const broaderResult = { items: [], matchCountTotal: 7 }
  const narrowResult = { items: [], matchCountTotal: 2 }
  apiClient.fetchJson
    .mockImplementationOnce(async () => {
      await auth.getAccessToken()
      return broaderResult
    })
    .mockResolvedValueOnce(narrowResult)
  await expect(service.query(query)).resolves.toBe(broaderResult)
  await auth.getAccessToken()
  await expect(service.query(query)).resolves.toBe(narrowResult)
  expect(apiClient.fetchJson).toHaveBeenCalledTimes(2)
})
