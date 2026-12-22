import React from 'react'
import { Button } from 'react-bootstrap'
import ErrorAlert from 'common/errors/ErrorAlert'
import { requiresMediaRefresh } from 'http/mediaErrors'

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
  const refresh = requiresMediaRefresh(error)
  const changed = refresh && error.status === 409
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
