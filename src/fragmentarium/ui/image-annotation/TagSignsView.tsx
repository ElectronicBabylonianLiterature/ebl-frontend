import React, { ReactNode } from 'react'

import AppContent from 'common/ui/AppContent'
import SessionContext from 'auth/SessionContext'
import { LoadingStatus } from 'common/ui/Spinner'
import { Session } from 'auth/Session'
import FragmentService from 'fragmentarium/application/FragmentService'
import { SectionCrumb, TextCrumb } from 'common/ui/Breadcrumbs'
import FragmentCrumb from 'fragmentarium/ui/FragmentCrumb'
import type AnnotatorComponent from 'fragmentarium/ui/image-annotation/Annotator'
import unavailableRoute from 'router/unavailableRoute'
import SignService from 'signs/application/SignService'

const Annotator = React.lazy<typeof AnnotatorComponent>(() =>
  import('fragmentarium/ui/image-annotation/Annotator').catch(() =>
    unavailableRoute('sign annotation tools', 'div'),
  ),
)

export default function TagSignsView({
  signService,
  fragmentService,
  number,
}: {
  signService: SignService
  fragmentService: FragmentService
  number: string
}): JSX.Element {
  return (
    <AppContent
      crumbs={[
        new SectionCrumb('Library'),
        new FragmentCrumb(number),
        new TextCrumb('Tag Signs'),
      ]}
      breadcrumbsFullWidth={false}
      wide
    >
      <SessionContext.Consumer>
        {(session: Session): ReactNode =>
          session.isAllowedToReadFragments() &&
          session.isAllowedToAnnotateFragments() ? (
            <React.Suspense
              fallback={
                <LoadingStatus>Loading sign annotation tools…</LoadingStatus>
              }
            >
              <Annotator
                number={number}
                fragmentService={fragmentService}
                signService={signService}
              />
            </React.Suspense>
          ) : (
            'Please log in with annotation permission to tag signs.'
          )
        }
      </SessionContext.Consumer>
    </AppContent>
  )
}
