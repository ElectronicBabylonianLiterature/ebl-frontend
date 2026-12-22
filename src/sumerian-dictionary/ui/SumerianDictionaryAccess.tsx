import React, { PropsWithChildren } from 'react'
import SessionContext from 'auth/SessionContext'
import { Session } from 'auth/Session'
import AppContent from 'common/ui/AppContent'
import { SectionCrumb } from 'common/ui/Breadcrumbs'

export const sumerianDictionaryCrumbs = [
  new SectionCrumb('Tools'),
  new SectionCrumb('Sumerian Dictionary'),
]

export function inSumerianDictionarySection(content: JSX.Element): JSX.Element {
  return (
    <AppContent crumbs={sumerianDictionaryCrumbs} hideHeading>
      {content}
    </AppContent>
  )
}

function SumerianDictionaryAccessNotice({
  session,
}: {
  session: Session
}): JSX.Element {
  return session.isGuestSession() ? (
    <p>Please log in to browse the Sumerian Dictionary.</p>
  ) : (
    <p>
      Your account does not have access to the Sumerian Dictionary yet. To ask
      for access, please contact the eBL team.
    </p>
  )
}

function showNotice(notice: JSX.Element): JSX.Element {
  return notice
}

export function SumerianDictionaryAccess({
  children,
  frame = showNotice,
}: PropsWithChildren<{
  frame?: (notice: JSX.Element) => JSX.Element
}>): JSX.Element {
  return (
    <SessionContext.Consumer>
      {(session: Session): React.ReactNode =>
        session.isAllowedToReadSumerianWords()
          ? children
          : frame(<SumerianDictionaryAccessNotice session={session} />)
      }
    </SessionContext.Consumer>
  )
}
