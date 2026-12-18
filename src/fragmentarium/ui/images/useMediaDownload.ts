import { useCallback, useEffect, useRef, useState } from 'react'
import { saveAs } from 'file-saver'
import { isCancellation } from 'common/utils/abortError'
import type MediaBinaryLoader from 'fragmentarium/application/MediaBinaryLoader'
import type { MediaResource } from 'fragmentarium/domain/media'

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
  const pending = useRef<{ request: Promise<Blob>; abort: AbortController }>()
  useEffect(
    () => () => {
      pending.current?.abort.abort()
      pending.current = undefined
      controller.current?.abort()
    },
    [binaryLoader, fragmentNumber, media.id, revision],
  )

  const loadOriginal = useCallback((): Promise<Blob> => {
    if (pending.current) return pending.current.request
    const abort = new AbortController()
    const request = binaryLoader
      .fetch(
        {
          fragmentNumber,
          mediaId: media.id,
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
  }, [binaryLoader, fragmentNumber, media.id, revision])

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
            const extension =
              blob.type === 'image/svg+xml' ? 'svg' : blob.type.split('/')[1]
            const name = fragmentNumber.replace(/[^a-zA-Z0-9._-]/g, '_')
            saveAs(blob, `eBL-${name}-${media.id}.${extension}`)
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
