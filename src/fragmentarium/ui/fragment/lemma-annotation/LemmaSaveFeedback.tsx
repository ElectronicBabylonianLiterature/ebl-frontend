import React, { useEffect, useRef, useState } from 'react'
import { Alert, Button } from 'react-bootstrap'
import { isEqual } from 'lodash'
import ErrorAlert from 'common/errors/ErrorAlert'
import { Fragment } from 'fragmentarium/domain/fragment'
import { LemmaSaveNeedsReload } from 'fragmentarium/ui/fragment/lemma-annotation/saveLemmaAnnotations'
import { Text } from 'transliteration/domain/text'

export default function LemmaSaveFeedback({
  error,
  text,
  reload,
  onRecovered,
}: {
  error: Error | null
  text: Text
  reload: (signal: AbortSignal) => Promise<Fragment>
  onRecovered: () => void
}): JSX.Element | null {
  const request = useRef<AbortController | null>(null)
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => () => request.current?.abort(), [])

  if (!(error instanceof LemmaSaveNeedsReload) || error.acknowledged) {
    return <ErrorAlert error={error} />
  }

  const checkTablet = async (): Promise<void> => {
    const controller = new AbortController()
    request.current = controller
    setChecking(true)
    setMessage(null)
    try {
      const current = await reload(controller.signal)
      if (controller.signal.aborted) return
      if (isEqual(current.text, text)) {
        onRecovered()
      } else {
        setMessage(
          'The tablet has changed on the server. Your edits are still visible. Check the latest tablet before resaving them.',
        )
      }
    } catch {
      if (!controller.signal.aborted) {
        setMessage('Could not check the tablet. Your edits are still here.')
      }
    } finally {
      if (!controller.signal.aborted) setChecking(false)
    }
  }

  return (
    <Alert variant="danger">
      {error.message}
      <div>
        <Button
          type="button"
          variant="outline-danger"
          disabled={checking}
          onClick={() => void checkTablet()}
        >
          {checking ? 'Checking tablet…' : 'Check tablet and keep edits'}
        </Button>
      </div>
      {message && <div role="status">{message}</div>}
    </Alert>
  )
}
