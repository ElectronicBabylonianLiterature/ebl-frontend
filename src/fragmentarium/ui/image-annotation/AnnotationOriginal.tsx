import React, { useEffect, useState } from 'react'
import useObjectUrl from 'common/hooks/useObjectUrl'
import type MediaBinaryLoader from 'fragmentarium/application/MediaBinaryLoader'
import type { AnnotationPhoto } from 'fragmentarium/ui/image-annotation/annotationPhoto'

export default function AnnotationOriginal({
  photo,
  binaryLoader,
  onError,
  onReady,
}: {
  photo: AnnotationPhoto
  binaryLoader: MediaBinaryLoader
  onError: (error?: Error) => void
  onReady: () => void
}): JSX.Element | null {
  const { binding, original } = photo
  const [blob, setBlob] = useState<Blob>()
  const [decoded, setDecoded] = useState(false)
  const url = useObjectUrl(blob)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    binaryLoader.fetch({ ...binding, representation: 'original' }, signal).then(
      (data) => {
        if (signal.aborted) return
        if (data.type !== original.mimeType || !data.size) onError()
        else setBlob(data)
      },
      (error: Error) => {
        if (!signal.aborted) onError(error)
      },
    )
    return () => controller.abort()
  }, [binaryLoader, binding, original, onError])
  return url ? (
    <img
      src={url}
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        objectFit: 'fill',
        visibility: decoded ? 'visible' : 'hidden',
        pointerEvents: 'none',
      }}
      onLoad={({ currentTarget }) => {
        if (
          currentTarget.naturalWidth !== original.width ||
          currentTarget.naturalHeight !== original.height
        )
          return onError()
        setDecoded(true)
        onReady()
      }}
      onError={() => onError()}
    />
  ) : null
}
