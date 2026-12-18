import React, { useState } from 'react'
import { useAuthentication } from 'auth/Auth'

export default function SessionRecovery(): JSX.Element {
  const auth = useAuthentication()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function retry(): Promise<void> {
    setPending(true)
    setFailed(false)
    try {
      await auth.getAccessToken()
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="alert alert-warning">
      <span role="status">
        {failed
          ? 'Could not restore access. Retry or sign in again.'
          : 'Your session has expired.'}
      </span>{' '}
      <button type="button" disabled={pending} onClick={retry}>
        {pending ? 'Restoring access…' : 'Retry access'}
      </button>{' '}
      <button type="button" onClick={() => auth.login()}>
        Sign in again
      </button>
    </div>
  )
}
