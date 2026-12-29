import { useCallback, useEffect, useRef, useState } from 'react'
import { saveAs } from 'file-saver'
import { isCancellation } from 'common/utils/abortError'
import type MediaBinaryLoader from 'fragmentarium/application/MediaBinaryLoader'
import type { MediaResource } from 'fragmentarium/domain/media'

function useOriginal(
  fragmentNumber: string,
  mediaId: string,
  revision: string | undefined,
  binaryLoader: MediaBinaryLoader,
) {
  const pending = useRef<{ request: Promise<Blob>; abort: AbortController }>()
  useEffect(
    () => () => {
      pending.current?.abort.abort()
      pending.current = undefined
    },
    [binaryLoader, fragmentNumber, mediaId, revision],
  )

  return useCallback((): Promise<Blob> => {
    if (pending.current) return pending.current.request
    const abort = new AbortController()
    const request = binaryLoader
      .fetch(
        {
          fragmentNumber,
          mediaId,
          representation: 'original',
          revision,
        },
        abort.signal,
      )
      .finally(() => {
        if (pending.current?.abort === abort) pending.current = undefined
      })
    pending.current = { request, abort }
    return request
  }, [binaryLoader, fragmentNumber, mediaId, revision])
}

function downloadName(
  fragmentNumber: string,
  mediaId: string,
  mimeType: string,
): string {
  const extension =
    mimeType === 'image/svg+xml' ? 'svg' : mimeType.split('/')[1]
  const name = fragmentNumber.replace(/[^a-zA-Z0-9._-]/g, '_')
  return `eBL-${name}-${mediaId}.${extension}`
}

export default function useMediaDownload(
  fragmentNumber: string,
  media: MediaResource,
  binaryLoader: MediaBinaryLoader,
): {
  loadOriginal: () => Promise<Blob>
  download: (original?: Blob) => void
  downloading: boolean
  error: Error | null
} {
  const revision =
    media.representations.original.revision ??
    media.representations.tiles?.revision
  const controller = useRef<AbortController | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const loadOriginal = useOriginal(
    fragmentNumber,
    media.id,
    revision,
    binaryLoader,
  )
  useEffect(() => () => controller.current?.abort(), [loadOriginal])

  const download = useCallback(
    (original?: Blob): void => {
      if (controller.current && !controller.current.signal.aborted) {
        return
      }
      const requestController = new AbortController()
      controller.current = requestController
      setDownloading(true)
      setError(null)
      const content = original ? Promise.resolve(original) : loadOriginal()
      content
        .then((blob) => {
          if (!requestController.signal.aborted) {
            saveAs(blob, downloadName(fragmentNumber, media.id, blob.type))
          }
        })
        .catch((downloadError: Error) => {
          if (!isCancellation(downloadError, requestController.signal)) {
            setError(downloadError)
          }
        })
        .finally(() => {
          if (!requestController.signal.aborted) {
            controller.current = null
            setDownloading(false)
          }
        })
    },
    [loadOriginal, fragmentNumber, media.id],
  )
  return { download, loadOriginal, downloading, error }
}
