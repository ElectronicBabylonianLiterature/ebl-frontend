import Auth0AuthenticationService, {
  Auth0ClientApi,
} from 'auth/Auth0AuthenticationService'
import { Session, guestSession } from 'auth/Session'
import { User } from 'auth/Auth'
import { createMockAuth0Client } from 'auth/react-auth0-spa.testSupport'

describe('Auth0AuthenticationService session', () => {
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

  describe('isAuthenticated', () => {
    test('returns true when authenticated', () => {
      authService = new Auth0AuthenticationService(
        mockAuth0Client,
        returnTo,
        true,
        testUser,
        testSession,
      )

      expect(authService.isAuthenticated()).toBe(true)
    })

    test('returns false when not authenticated', () => {
      authService = new Auth0AuthenticationService(
        mockAuth0Client,
        returnTo,
        false,
        {},
        guestSession,
      )

      expect(authService.isAuthenticated()).toBe(false)
    })
  })

  describe('getSession', () => {
    test('returns correct session', () => {
      authService = new Auth0AuthenticationService(
        mockAuth0Client,
        returnTo,
        true,
        testUser,
        testSession,
      )

      expect(authService.getSession()).toBe(testSession)
    })
  })

  describe('getUser', () => {
    test('returns correct user', () => {
      authService = new Auth0AuthenticationService(
        mockAuth0Client,
        returnTo,
        true,
        testUser,
        testSession,
      )

      expect(authService.getUser()).toBe(testUser)
    })

    test('returns empty user object when not authenticated', () => {
      authService = new Auth0AuthenticationService(
        mockAuth0Client,
        returnTo,
        false,
        {},
        guestSession,
      )

      expect(authService.getUser()).toEqual({})
    })
  })

  describe('login', () => {
    test('calls loginWithRedirect with the current path, query and hash', () => {
      const originalPathname = window.location.pathname
      Object.defineProperty(window, 'location', {
        value: {
          pathname: '/test-path',
          search: '?query=lugal',
          hash: '#signs-base',
        },
        writable: true,
      })

      authService = new Auth0AuthenticationService(
        mockAuth0Client,
        returnTo,
        false,
        {},
        guestSession,
      )

      authService.login()

      expect(mockAuth0Client.loginWithRedirect).toHaveBeenCalledWith({
        appState: { targetUrl: '/test-path?query=lugal#signs-base' },
      })

      Object.defineProperty(window, 'location', {
        value: { pathname: originalPathname },
        writable: true,
      })
    })
  })

  describe('logout', () => {
    test('calls auth0Client logout with returnTo parameter', () => {
      authService = new Auth0AuthenticationService(
        mockAuth0Client,
        returnTo,
        true,
        testUser,
        testSession,
      )

      authService.logout()

      expect(mockAuth0Client.logout).toHaveBeenCalledWith({
        logoutParams: {
          returnTo: returnTo,
        },
      })
    })
  })
})
