import { Auth0Client } from '@auth0/auth0-spa-js'
import {
  Session,
  expiredSession,
  guestSession,
  invalidSession,
  isSessionRenewalUnresolved,
  renewalFailedSession,
  renewingSession,
} from 'auth/Session'
import { ExpiredTokenError, readTokenSession } from 'auth/tokenSession'
import { AuthenticationService, User } from 'auth/Auth'

export type Auth0ClientApi = Pick<
  Auth0Client,
  | 'getTokenSilently'
  | 'loginWithRedirect'
  | 'logout'
  | 'isAuthenticated'
  | 'getUser'
  | 'handleRedirectCallback'
  | 'checkSession'
>

export type RedirectAppState = { targetUrl?: string }

interface InitialSession {
  readonly user: User | undefined
  readonly session?: Session
  readonly expiresAt?: number
}

export default class Auth0AuthenticationService implements AuthenticationService {
  private readonly auth0Client: Auth0ClientApi
  private readonly user: User
  private session: Session
  private lastPermissionKey: string
  get searchPermissionKey(): string {
    return this.lastPermissionKey
  }
  private revision = 0
  get sessionRevision(): number {
    return this.revision
  }
  private expiresAt?: number
  private readonly listeners = new Set<() => void>()
  private expiryTimer?: ReturnType<typeof setTimeout>
  private pendingToken?: Promise<string>
  private readonly returnTo: string
  private _isAuthenticated: boolean

  constructor(
    auth0Client: Auth0ClientApi,
    returnTo: string,
    initial?: InitialSession,
  ) {
    this.auth0Client = auth0Client
    this.user = initial?.user ?? {}
    this.session = initial?.session ?? guestSession
    this.lastPermissionKey = this.session.permissionKey
    this.expiresAt = initial?.expiresAt
    this.returnTo = returnTo
    this._isAuthenticated = initial !== undefined
  }
  login(): void {
    const { pathname, search, hash } = window.location
    this.auth0Client.loginWithRedirect({
      appState: { targetUrl: pathname + search + hash },
    })
  }
  async logout(): Promise<void> {
    this._isAuthenticated = false
    this.updateSession(guestSession)
    await this.auth0Client.logout({
      logoutParams: {
        returnTo: this.returnTo,
      },
    })
  }
  getSession(): Session {
    return this.expiresAt !== undefined && Date.now() >= this.expiresAt
      ? this.expiringSession()
      : this.session
  }

  private expiringSession(): Session {
    return this.user.sub && this.listeners.size
      ? renewingSession
      : expiredSession
  }
  isAuthenticated(): boolean {
    return this._isAuthenticated
  }
  subscribeSession = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    this.scheduleExpiry()
    return () => {
      this.listeners.delete(listener)
      if (!this.listeners.size) clearTimeout(this.expiryTimer)
    }
  }

  private updateSession(session: Session, expiresAt?: number): void {
    const changed =
      this.session.permissionKey !== session.permissionKey ||
      this.getSession().permissionKey !== session.permissionKey ||
      sessionAvailability(this.session) !== sessionAvailability(session)
    if (
      !isSessionRenewalUnresolved(session) &&
      this.lastPermissionKey !== session.permissionKey
    ) {
      this.lastPermissionKey = session.permissionKey
      this.revision++
    }
    if (changed) this.session = session
    this.expiresAt = expiresAt
    this.scheduleExpiry()
    if (changed) this.listeners.forEach((listener) => listener())
  }

  private scheduleExpiry(): void {
    clearTimeout(this.expiryTimer)
    if (this.expiresAt === undefined || !this.listeners.size) return
    this.expiryTimer = setTimeout(
      () => {
        if (this.expiresAt !== undefined && Date.now() < this.expiresAt) {
          this.scheduleExpiry()
          return
        }
        this.updateSession(this.expiringSession())
        void this.getAccessToken().catch(() => undefined)
      },
      Math.min(Math.max(0, this.expiresAt - Date.now()), 2147483647),
    )
  }

  getAccessToken(): Promise<string> {
    if (!this.pendingToken) {
      this.pendingToken = this.readAccessToken().finally(() => {
        this.pendingToken = undefined
      })
    }
    return this.pendingToken
  }

  private async readAccessToken(): Promise<string> {
    try {
      const authenticated = this._isAuthenticated
      const token = await this.auth0Client.getTokenSilently({ cacheMode: 'on' })
      if (authenticated && !this._isAuthenticated) throw new Error('Logged out')
      if (this._isAuthenticated) {
        try {
          const { session, expiresAt } = readTokenSession(
            token,
            this.user.sub,
            sessionAvailability(this.getSession()) !== undefined,
          )
          this.updateSession(session, expiresAt)
        } catch (error) {
          this.updateSession(
            error instanceof ExpiredTokenError
              ? expiredSession
              : invalidSession,
          )
          throw error
        }
      }
      return token
    } catch (error) {
      const err = error as Error
      if (
        err.message &&
        (err.message.includes('Login required') ||
          err.message.includes('Consent required'))
      ) {
        this.updateSession(
          this._isAuthenticated && this.user.sub
            ? renewalFailedSession
            : expiredSession,
        )
        throw new Error('Authentication expired. Please log in again.')
      }
      if (this.session === renewingSession)
        this.updateSession(renewalFailedSession)
      throw error
    }
  }
  getUser(): User {
    return this.user
  }
}

function sessionAvailability(session: Session): Session | undefined {
  return session === invalidSession || isSessionRenewalUnresolved(session)
    ? session
    : undefined
}
