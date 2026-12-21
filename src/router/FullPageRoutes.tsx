import React, { ReactNode } from 'react'
import SessionContext from 'auth/SessionContext'
import { LoadingStatus } from 'common/ui/Spinner'
import { Route } from 'router/compat'
import unavailableRoute from 'router/unavailableRoute'
import type SimpleFragmentComponent from 'fragmentarium/ui/fragment/SimpleFragmentView'
import Services from 'router/Services'
import { HeadTagsService, helmetContext } from 'router/head'
import { HelmetProvider } from 'react-helmet-async'

const SimpleFragmentView = React.lazy<typeof SimpleFragmentComponent>(() =>
  import('fragmentarium/ui/fragment/SimpleFragmentView').catch(() =>
    unavailableRoute('fragment'),
  ),
)

export default function FullPageRoutes(services: Services): JSX.Element[] {
  return [
    <Route
      key="SimpleFragmentView"
      path="/library/:id/html"
      exact
      render={({ match }): ReactNode => (
        <HelmetProvider context={helmetContext}>
          <HeadTagsService
            title={`Simple View of ${match.params.id}`}
            description={`Simple View of ${match.params.id}`}
          >
            <SessionContext.Consumer>
              {(session) => (
                <React.Suspense
                  fallback={<LoadingStatus>Loading fragment…</LoadingStatus>}
                >
                  <SimpleFragmentView
                    fragmentService={services.fragmentService}
                    session={session}
                    number={decodeURIComponent(match.params.id ?? '')}
                  />
                </React.Suspense>
              )}
            </SessionContext.Consumer>
          </HeadTagsService>
        </HelmetProvider>
      )}
    />,
  ]
}
