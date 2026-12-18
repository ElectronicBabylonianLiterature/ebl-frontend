import { useContext } from 'react'
import SessionContext from 'auth/SessionContext'

export default function useAnnotationAccess(): boolean {
  const session = useContext(SessionContext)
  return (
    session.isAllowedToReadFragments() && session.isAllowedToAnnotateFragments()
  )
}
