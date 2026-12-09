import { useContext } from 'react'
import { AuthenticationService, useAuthentication } from 'auth/Auth'
import { Session } from 'auth/Session'
import SessionContext from 'auth/SessionContext'

let uncacheableSession = 0

export default function getSearchCacheScope(
  auth: AuthenticationService,
  session?: Session,
): string {
  if (!auth.isAuthenticated()) return 'guest'

  try {
    const subject = auth.getUser().sub?.trim()
    if (subject)
      return (
        'authenticated:' +
        JSON.stringify([
          subject,
          (session ?? auth.getSession()).permissionKey,
          auth.sessionRevision ?? 0,
        ])
      )
  } catch {
    return uncacheableScope()
  }
  return uncacheableScope()
}

function uncacheableScope(): string {
  return `authenticated:uncacheable-session:${++uncacheableSession}`
}

export function useSearchCacheScope(): string {
  return getSearchCacheScope(useAuthentication(), useContext(SessionContext))
}
