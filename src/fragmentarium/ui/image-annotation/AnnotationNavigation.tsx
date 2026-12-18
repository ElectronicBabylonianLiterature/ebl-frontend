import React, { useContext, useEffect } from 'react'
import {
  UNSAFE_DataRouterContext as DataRouterContext,
  useBlocker,
} from 'react-router-dom'

function ConfirmNavigation(): null {
  useBlocker(
    () => !window.confirm('Leave Tag Signs? You may lose unsaved work.'),
  )
  return null
}

export default function AnnotationNavigation(): JSX.Element | null {
  const router = useContext(DataRouterContext)
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent): void => {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])
  return router ? <ConfirmNavigation /> : null
}
