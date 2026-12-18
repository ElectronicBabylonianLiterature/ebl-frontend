import React, { useSyncExternalStore } from 'react'
import ReactGA from 'react-ga4'

import SessionContext from 'auth/SessionContext'
import ErrorBoundary from 'common/errors/ErrorBoundary'

import { useAuthentication } from 'auth/Auth'
import {
  invalidSession,
  renewingSession,
  isSessionRenewalUnresolved,
} from 'auth/Session'
import SessionRecovery from 'auth/SessionRecovery'
import Router from 'router/router'
import { DictionaryContext } from 'dictionary/ui/dictionary-context'
import Services from 'router/Services'

if (process.env.REACT_APP_GA_TRACKING_ID) {
  ReactGA.initialize(process.env.REACT_APP_GA_TRACKING_ID)
}

const subscribeStaticSession = () => () => undefined

function App(services: Services): JSX.Element {
  const authenticationService = useAuthentication()
  const session = useSyncExternalStore(
    authenticationService.subscribeSession ?? subscribeStaticSession,
    () => authenticationService.getSession(),
  )
  return (
    <SessionContext.Provider value={session}>
      {session === renewingSession ? (
        <p role="status">Restoring access…</p>
      ) : (
        (session === invalidSession || isSessionRenewalUnresolved(session)) &&
        authenticationService.isAuthenticated() && <SessionRecovery />
      )}
      <DictionaryContext.Provider value={services.wordService}>
        <ErrorBoundary>
          <Router {...services} />
        </ErrorBoundary>
      </DictionaryContext.Provider>
    </SessionContext.Provider>
  )
}

export default App
