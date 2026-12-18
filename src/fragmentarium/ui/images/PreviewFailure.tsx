import React from 'react'
import { Button } from 'react-bootstrap'
import ErrorAlert from 'common/errors/ErrorAlert'
import { ApiError } from 'http/ApiClient'

export function requiresMediaRefresh(error?: Error | null): error is ApiError {
  return (
    error instanceof ApiError &&
    [401, 403, 404, 409].includes(error.status ?? 0)
  )
}

export default function PreviewFailure({
  error,
  mediaId,
  onRefresh,
  onDownload,
  onRetry,
}: {
  error: Error
  mediaId: string
  onRefresh?: (mediaId: string) => void
  onDownload: () => void
  onRetry: () => void
}): JSX.Element {
  const status = error instanceof ApiError ? error.status : undefined
  const changed = status === 409
  const refresh = requiresMediaRefresh(error)
  return (
    <>
      <ErrorAlert
        error={
          changed
            ? new Error(
                'This photograph has changed. Reload the gallery to view the current version.',
              )
            : error
        }
        onRetry={refresh && onRefresh ? () => onRefresh(mediaId) : onRetry}
      />
      {!refresh && (
        <Button onClick={() => onDownload()}>Download original</Button>
      )}
    </>
  )
}
