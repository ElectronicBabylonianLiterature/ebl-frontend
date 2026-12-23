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
  const [lastSubject, setLastSubject] = useState(
    authorized ? subject : undefined,
  )
  const unresolved = authenticated && isSessionRenewalUnresolved(session)
  const paused = unresolved && subject === lastSubject
  const hasAccess = authorized || paused
  const activeSubject = hasAccess ? subject : undefined
  if (lastSubject !== activeSubject) setLastSubject(activeSubject)
  return {
    auth,
    authenticated,
    subject,
    authorized,
    paused,
    restoring: unresolved && !hasAccess,
    hasAccess,
  }
}
