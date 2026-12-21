import React, { useLayoutEffect } from 'react'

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
  const { subject, paused, hasAccess } = useAccessDuringRenewal(
    (session) =>
      session.isAllowedToReadFragments() &&
      session.isAllowedToAnnotateFragments(),
  )
  useLayoutEffect(() => {
    if (!paused) return
    const pauseShortcut = (event: KeyboardEvent): void => {
      if (['Escape', 'Delete', 'y', 'Y'].includes(event.key))
        event.stopPropagation()
    }
    document.addEventListener('keydown', pauseShortcut, true)
    document.addEventListener('keypress', pauseShortcut, true)
    return () => {
      document.removeEventListener('keydown', pauseShortcut, true)
      document.removeEventListener('keypress', pauseShortcut, true)
    }
  }, [paused])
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
      {hasAccess ? (
        <fieldset
          key={JSON.stringify(subject)}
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
      ) : (
        'Please log in with annotation permission to tag signs.'
      )}
    </AppContent>
  )
}
