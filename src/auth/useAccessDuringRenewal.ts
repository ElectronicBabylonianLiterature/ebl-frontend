import { useContext, useState } from 'react'
import { getSessionIdentity, useAuthentication } from 'auth/Auth'
import { isSessionRenewalUnresolved, Session } from 'auth/Session'
import SessionContext from 'auth/SessionContext'

export default function useAccessDuringRenewal(
  permission: (session: Session) => boolean,
) {
  const auth = useAuthentication()
  const session = useContext(SessionContext)
  const subject = getSessionIdentity(auth)
  const authenticated = subject !== undefined
  const authorized = permission(session)
  const [lastSubject, setLastSubject] = useState(
    authorized ? subject : undefined,
  )
  const paused =
    isSessionRenewalUnresolved(session) &&
    authenticated &&
    subject === lastSubject
  const hasAccess = authorized || paused
  const activeSubject = hasAccess ? subject : undefined
  if (lastSubject !== activeSubject) setLastSubject(activeSubject)
  return { auth, authenticated, subject, authorized, paused, hasAccess }
}
