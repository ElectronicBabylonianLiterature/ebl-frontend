import { useContext } from 'react'
import {
  AuthenticationService,
  getSessionIdentity,
  useAuthentication,
} from 'auth/Auth'
import { Session } from 'auth/Session'
import SessionContext from 'auth/SessionContext'

export default function getSearchCacheScope(
  auth: AuthenticationService,
  session?: Session,
): string {
  const identity = getSessionIdentity(auth)
  if (identity === undefined) return 'guest'

  const permissionKey =
    auth.searchPermissionKey ?? (session ?? auth.getSession()).permissionKey
  const revision = auth.sessionRevision ?? 0
  const prefix =
    typeof identity === 'string'
      ? 'authenticated:'
      : 'authenticated:uncacheable-session:'
  return prefix + JSON.stringify([identity, permissionKey, revision])
}

export function useSearchCacheScope(): string {
  return getSearchCacheScope(useAuthentication(), useContext(SessionContext))
}
