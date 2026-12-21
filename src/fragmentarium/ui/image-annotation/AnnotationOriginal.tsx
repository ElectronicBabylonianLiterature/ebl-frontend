import React, { useEffect, useState } from 'react'
import useObjectUrl from 'common/hooks/useObjectUrl'
import type MediaBinaryLoader from 'fragmentarium/application/MediaBinaryLoader'
import type { AnnotationPhoto } from 'fragmentarium/ui/image-annotation/annotationPhoto'

function matchesOriginal(
  { original, display }: AnnotationPhoto,
  width: number,
  height: number,
): boolean {
  if (width === original.width && height === original.height) return true
  return (
    display.width === display.height &&
    width === original.height &&
    height === original.width
  )
}

export default function AnnotationOriginal({
  photo,
  binaryLoader,
  onError,
  onReady,
}: {
  photo: AnnotationPhoto
  binaryLoader: MediaBinaryLoader
  onError: (error?: Error) => void
  onReady: (size: { width: number; height: number }) => void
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
        const { naturalWidth: width, naturalHeight: height } = currentTarget
        if (!matchesOriginal(photo, width, height)) return onError()
        setDecoded(true)
        onReady({ width, height })
      }}
      onError={() => onError()}
    />
  ) : null
}
