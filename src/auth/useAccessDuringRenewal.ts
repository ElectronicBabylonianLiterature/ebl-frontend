import { useContext, useState } from 'react'
import {
  AuthenticationService,
  getSessionIdentity,
  useAuthentication,
} from 'auth/Auth'
import { isSessionRenewalUnresolved, Session } from 'auth/Session'
import SessionContext from 'auth/SessionContext'

interface RenewalAccess {
  auth: AuthenticationService
  authenticated: boolean
  subject: ReturnType<typeof getSessionIdentity>
  permissionKey: string
  authorized: boolean
  paused: boolean
  restoring: boolean
  hasAccess: boolean
}

export default function useAccessDuringRenewal(
  permission: (session: Session) => boolean,
): RenewalAccess {
  const auth = useAuthentication()
  const session = useContext(SessionContext)
  const subject = getSessionIdentity(auth)
  const authenticated = subject !== undefined
  const authorized = permission(session)
  const [lastAccess, setLastAccess] = useState({
    subject: authorized ? subject : undefined,
    permissionKey: session.permissionKey,
  })
  const unresolved = authenticated && isSessionRenewalUnresolved(session)
  const paused = unresolved && subject === lastAccess.subject
  const hasAccess = authorized || paused
  const activeSubject = hasAccess ? subject : undefined
  const permissionKey = paused
    ? lastAccess.permissionKey
    : session.permissionKey
  if (
    lastAccess.subject !== activeSubject ||
    lastAccess.permissionKey !== permissionKey
  ) {
    setLastAccess({ subject: activeSubject, permissionKey })
  }
  return {
    auth,
    authenticated,
    subject,
    permissionKey,
    authorized,
    paused,
    restoring: unresolved && !hasAccess,
    hasAccess,
  }
}
