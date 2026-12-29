import React from 'react'

import AppContent from 'common/ui/AppContent'
import useAccessDuringRenewal from 'auth/useAccessDuringRenewal'
import Spinner from 'common/ui/Spinner'
import FragmentService from 'fragmentarium/application/FragmentService'
import { SectionCrumb, TextCrumb } from 'common/ui/Breadcrumbs'
import FragmentCrumb from 'fragmentarium/ui/FragmentCrumb'
import SignService from 'signs/application/SignService'

const Annotator = React.lazy(
  () => import('fragmentarium/ui/image-annotation/Annotator'),
)

export default function TagSignsView(props: Props): JSX.Element {
  return <AnnotationPage key={props.number} {...props} />
}

type Props = {
  signService: SignService
  fragmentService: FragmentService
  number: string
}
function AnnotationPage({
  signService,
  fragmentService,
  number,
}: Props): JSX.Element {
  const { subject, permissionKey, paused, restoring, hasAccess } =
    useAccessDuringRenewal(
      (session) =>
        session.isAllowedToReadFragments() &&
        session.isAllowedToAnnotateFragments(),
    )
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
      {paused && (
        <p role="status">
          Sign editing is paused. Retry access to keep your draft on this page.
          Signing in again will discard unsaved annotations.
        </p>
      )}
      {restoring && <p>Waiting for access to Tag Signs to be restored.</p>}
      {hasAccess && (
        <fieldset
          key={JSON.stringify([subject, permissionKey])}
          disabled={paused}
          hidden={paused}
        >
          <React.Suspense
            fallback={
              <span role="status">
                <Spinner>Loading sign annotation tools…</Spinner>
              </span>
            }
          >
            <Annotator
              number={number}
              fragmentService={fragmentService}
              signService={signService}
            />
          </React.Suspense>
        </fieldset>
      )}
      {!hasAccess &&
        !restoring &&
        'Please log in with annotation permission to tag signs.'}
    </AppContent>
  )
}
