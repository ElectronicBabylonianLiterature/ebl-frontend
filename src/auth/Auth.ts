import React, { useContext } from 'react'
import _ from 'lodash'
import { guestSession, Session } from 'auth/Session'

import applicationScopes from 'auth/applicationScopes.json'

export const eblNameProperty = 'https://ebabylon.org/eblName'

const defaultScopes = ['openid', 'profile']
export const scopeString = defaultScopes
  .concat(_.values(applicationScopes))
  .join(' ')

export interface User {
  [eblNameProperty]?: string
  name?: string
  sub?: string
}

export interface AuthenticationService {
  login(): void
  logout(): Promise<void>
  readonly searchPermissionKey?: string
  readonly sessionRevision?: number
  subscribeSession?: (listener: () => void) => () => void
  getSession(): Session
  isAuthenticated(): boolean
  getAccessToken(): Promise<string>
  getUser(): User
}

const defaultAuthenticationService: AuthenticationService = {
  login: _.noop,
  async logout() {
    return Promise.resolve()
  },
  getSession() {
    return guestSession
  },
  isAuthenticated() {
    return false
  },
  getAccessToken() {
    throw new Error('Not authenticated')
  },
  getUser() {
    throw new Error('Not authenticated')
  },
}

export const AuthenticationContext = React.createContext<AuthenticationService>(
  defaultAuthenticationService,
)

export function useAuthentication(): AuthenticationService {
  return useContext(AuthenticationContext)
}

const sessionIds = new WeakMap<AuthenticationService, number>()
let nextSessionId = 0

export function getSessionIdentity(
  auth: AuthenticationService,
): string | number | undefined {
  if (!auth.isAuthenticated()) return undefined
  let subject: string | undefined
  try {
    subject = auth.getUser().sub?.trim()
  } catch {
    subject = undefined
  }
  if (subject) return subject
  const existing = sessionIds.get(auth)
  if (existing !== undefined) return existing
  const id = ++nextSessionId
  sessionIds.set(auth, id)
  return id
}
