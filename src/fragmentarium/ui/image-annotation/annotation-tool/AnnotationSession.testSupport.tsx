import React from 'react'
import MemorySession from 'auth/Session'
import SessionContext from 'auth/SessionContext'

export const annotationSession = new MemorySession([
  'read:fragments',
  'annotate:fragments',
])

export default function AnnotationSession({
  children,
}: React.PropsWithChildren): JSX.Element {
  return (
    <SessionContext.Provider value={annotationSession}>
      {children}
    </SessionContext.Provider>
  )
}
