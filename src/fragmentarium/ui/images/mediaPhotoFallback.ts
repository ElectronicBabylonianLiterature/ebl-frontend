import { useMemo, useState } from 'react'
import type MediaBinaryLoader from 'fragmentarium/application/MediaBinaryLoader'
import type { MediaResource } from 'fragmentarium/domain/media'
import { canRecoverMedia } from 'fragmentarium/ui/images/MediaGalleryLoader'
import { isRasterMediaMimeType } from 'fragmentarium/domain/media'

export default function usePhotoFallback(
  loader: MediaBinaryLoader,
  media: readonly MediaResource[],
  selectedId: string,
): {
  binaryLoader: MediaBinaryLoader
  offerLegacy: boolean
  onErrorCapture: React.ReactEventHandler
} {
  const [unavailable, setUnavailable] = useState(false)
  const binaryLoader = useMemo<MediaBinaryLoader>(
    () => ({
      async fetch(request, signal) {
        if (
          request.representation !== 'display' ||
          !media.some(
            (item) => item.id === request.mediaId && item.type === 'PHOTO',
          )
        )
          return loader.fetch(request, signal)
        try {
          const blob = await loader.fetch(request, signal)
          if (!signal?.aborted)
            setUnavailable(!isRasterMediaMimeType(blob.type) || !blob.size)
          return blob
        } catch (error) {
          if (!signal?.aborted) setUnavailable(canRecoverMedia(error))
          throw error
        }
      },
    }),
    [loader, media],
  )
  const offerLegacy =
    unavailable ||
    !media.some(
      ({ type, representations }) =>
        type === 'PHOTO' && representations.display,
    )
  return {
    binaryLoader,
    offerLegacy,
    onErrorCapture: ({ target }) => {
      if (
        target instanceof HTMLImageElement &&
        target.closest('article') &&
        media.some(
          (item) =>
            item.id === selectedId &&
            item.type === 'PHOTO' &&
            item.representations.display,
        )
      )
        setUnavailable(true)
    },
  }
}
