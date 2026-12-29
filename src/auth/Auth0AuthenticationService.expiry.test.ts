import Auth0AuthenticationService from 'auth/Auth0AuthenticationService'
import MemorySession, { expiredSession, invalidSession } from 'auth/Session'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import {
  createMockAuth0Client,
  unsignedAccessToken,
} from 'auth/react-auth0-spa.testSupport'

test.each([
  [{ sub: 'other' }, /identity changed/],
  [{ sub: 'one', exp: 1 }, /expired/],
])(
  'rejects invalid renewed claims and clears the old session',
  async (claims, error) => {
    const client = createMockAuth0Client()
    client.getTokenSilently.mockResolvedValue(
      unsignedAccessToken(claims as Record<string, unknown>),
    )
    const auth = new Auth0AuthenticationService(client, '/', {
      user: { sub: 'one' },
      session: new MemorySession(['read:fragments']),
    })
    await expect(auth.getAccessToken()).rejects.toThrow(error as RegExp)
    expect(auth.getSession()).toBe(
      'exp' in claims ? expiredSession : invalidSession,
    )
  },
)

test('a session longer than the browser timer limit stays active and unsubscribing stops renewal', () => {
  jest.useFakeTimers()
  try {
    const client = createMockAuth0Client()
    const auth = new Auth0AuthenticationService(client, '/', {
      user: { sub: 'one' },
      session: new MemorySession(['read:fragments']),
      expiresAt: Date.now() + 2147483647 + 1000,
    })
    const unsubscribe = auth.subscribeSession(jest.fn())
    const second = auth.subscribeSession(jest.fn())
    second()
    jest.advanceTimersByTime(2147483647)
    expect(auth.getSession().isAllowedToReadFragments()).toBe(true)
    unsubscribe()
    jest.advanceTimersByTime(1000)
    expect(auth.getSession()).toBe(expiredSession)
    expect(client.getTokenSilently).not.toHaveBeenCalled()
  } finally {
    jest.useRealTimers()
  }
})

test('a pending renewal cannot restore access after logout', async () => {
  const pending = deferred<string>()
  const client = createMockAuth0Client()
  client.getTokenSilently.mockReturnValue(pending.promise)
  const auth = new Auth0AuthenticationService(client, '/', {
    user: { sub: 'one' },
    session: new MemorySession(['read:fragments']),
  })
  const renewal = auth.getAccessToken()
  await auth.logout()
  pending.resolve(
    unsignedAccessToken({ sub: 'one', permissions: ['read:fragments'] }),
  )
  await expect(renewal).rejects.toThrow('Logged out')
  expect(auth.isAuthenticated()).toBe(false)
  expect(auth.getSession().isGuestSession()).toBe(true)
})

test('allows a small clock difference without repeatedly renewing the same token', async () => {
  jest.useFakeTimers()
  try {
    const client = createMockAuth0Client()
    client.getTokenSilently.mockResolvedValue(
      unsignedAccessToken({
        sub: 'one',
        exp: Math.floor(Date.now() / 1000) - 15,
        permissions: ['read:fragments'],
      }),
    )
    const auth = new Auth0AuthenticationService(client, '/', {
      user: { sub: 'one' },
    })
    const unsubscribe = auth.subscribeSession(jest.fn())
    await auth.getAccessToken()
    jest.advanceTimersByTime(1000)
    expect(auth.getSession().isAllowedToReadFragments()).toBe(true)
    expect(client.getTokenSilently).toHaveBeenCalledTimes(1)
    unsubscribe()
  } finally {
    jest.useRealTimers()
  }
})
