import React from 'react'
import { Alert, Button } from 'react-bootstrap'
import focusIfUnfocused from 'common/utils/focusIfUnfocused'

export default function ErrorAlert({
  error,
  onRetry,
  restoreFocus = false,
}: {
  error: Error | null
  onRetry?: () => void
  restoreFocus?: boolean
}): JSX.Element | null {
  return (
    error && (
      <Alert variant="danger">
        {error.message}
        {onRetry && (
          <div>
            <Button
              variant="danger"
              onClick={onRetry}
              ref={restoreFocus ? focusIfUnfocused : undefined}
            >
              Retry
            </Button>
          </div>
        )}
      </Alert>
    )
  )
}
