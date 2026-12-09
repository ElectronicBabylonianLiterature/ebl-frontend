import { Auth0Client } from '@auth0/auth0-spa-js'
import { Session, expiredSession, guestSession } from 'auth/Session'
import { readTokenSession } from 'auth/tokenSession'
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

export default class Auth0AuthenticationService implements AuthenticationService {
  private readonly auth0Client: Auth0ClientApi
  private readonly user: User
  private session: Session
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
    isAuthenticated = false,
    user: User = {},
    session: Session = guestSession,
    expiresAt?: number,
  ) {
    this.auth0Client = auth0Client
    this.user = user
    this.session = session
    this.expiresAt = expiresAt
    this.returnTo = returnTo
    this._isAuthenticated = isAuthenticated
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
      ? expiredSession
      : this.session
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
      (this.session === expiredSession) !== (session === expiredSession)
    if (changed) {
      this.session = session
      this.revision++
    }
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
        this.updateSession(expiredSession)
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
          const { session, expiresAt } = readTokenSession(token, this.user.sub)
          this.updateSession(session, expiresAt)
        } catch (error) {
          this.updateSession(expiredSession)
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
        this.updateSession(expiredSession)
        throw new Error('Authentication expired. Please log in again.')
      }
      throw error
    }
  }
  getUser(): User {
    return this.user
  }
}
