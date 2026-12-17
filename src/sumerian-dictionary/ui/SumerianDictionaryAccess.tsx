import React, { PropsWithChildren } from 'react'
import SessionContext from 'auth/SessionContext'
import { Session } from 'auth/Session'
import NotFoundPage from 'NotFoundPage'

export function SumerianDictionaryAccess({
  children,
}: PropsWithChildren<unknown>): JSX.Element {
  return (
    <SessionContext.Consumer>
      {(session: Session): React.ReactNode =>
        session.isAllowedToReadSumerianWords() ? children : <NotFoundPage />
      }
    </SessionContext.Consumer>
  )
}
