import React, { useCallback, useLayoutEffect, useState } from 'react'
import { Button } from 'react-bootstrap'
import type MediaBinaryLoader from 'fragmentarium/application/MediaBinaryLoader'
import MediaTileLayer from 'fragmentarium/ui/images/MediaTileLayer'
import RasterImageViewer from 'fragmentarium/ui/images/RasterImageViewer'
import {
  invalidatesPhoto,
  useAnnotationStage,
} from 'fragmentarium/ui/image-annotation/useAnnotationStage'
import type { AnnotationPhoto } from 'fragmentarium/ui/image-annotation/annotationPhoto'

interface Props {
  photo: AnnotationPhoto
  binaryLoader: MediaBinaryLoader
  setTarget: (target: HTMLDivElement | null) => void
  pan: boolean
  togglePan: () => void
  setDetailBlocked: (blocked: boolean) => void
  setReady: (ready: boolean) => void
  invalidate: (error: Error) => void
}

export default function AnnotationPreview(props: Props): JSX.Element {
  const [attempt, retry] = useState(0)
  return (
    <PreviewAttempt key={attempt} {...props} retry={() => retry(attempt + 1)} />
  )
}

function PreviewAttempt({
  photo,
  binaryLoader,
  setTarget,
  pan,
  togglePan,
  setReady,
  setDetailBlocked,
  invalidate,
  retry,
}: Props & { retry: () => void }): JSX.Element {
  const { display, binding, tiles } = photo
  const [decoded, setDecoded] = useState(false)
  const [failed, setFailed] = useState(false)
  const [limited, setLimited] = useState(false)
  const [tileError, setTileError] = useState(false)
  useLayoutEffect(
    () => setDetailBlocked(tileError || limited),
    [setDetailBlocked, tileError, limited],
  )
  const preview = useAnnotationStage(
    'preview',
    useCallback(
      async (signal: AbortSignal) => {
        const data = await binaryLoader.fetch(
          { ...binding, representation: 'display' },
          signal,
        )
        if (data.type !== display.mimeType || !data.size)
          throw new Error('Invalid photograph response.')
        return data
      },
      [binaryLoader, binding, display],
    ),
    invalidate,
  )
  const onTileError = useCallback(
    (error?: Error) => {
      if (error && invalidatesPhoto(error)) invalidate(error)
      else setTileError(true)
    },
    [invalidate],
  )
  const onFailure = (): void => {
    if (decoded) invalidate(new Error('Preview no longer available.'))
    else setFailed(true)
  }
  const onLoad = (image: HTMLImageElement): void => {
    if (
      image.naturalWidth === display.width &&
      image.naturalHeight === display.height
    ) {
      setReady(true)
      setDecoded(true)
    } else onFailure()
  }

  if (!preview.data) return <>{preview.status}</>
  if (failed)
    return (
      <div role="alert">
        Cannot decode the preview at its expected dimensions.{' '}
        <Button onClick={retry}>Retry preview</Button>
      </div>
    )
  return (
    <>
      <p>
        Drag to draw. Tap a box to edit it. Hold Shift or select Pan to move the
        photograph.
      </p>
      <RasterImageViewer
        image={preview.data}
        description={binding.fragmentNumber}
        fileName={binding.fragmentNumber}
        nativeWidth={tiles?.width}
        onImageError={onFailure}
        annotation={{
          width: display.width,
          height: display.height,
          onLoad,
          pan,
          togglePan,
        }}
        detailLayer={
          <>
            {tiles && !tileError && (
              <MediaTileLayer
                tiles={tiles}
                binaryLoader={binaryLoader}
                fragmentNumber={binding.fragmentNumber}
                mediaId={binding.mediaId}
                previewWidth={display.width}
                onError={onTileError}
                onLimit={setLimited}
              />
            )}
            <div ref={setTarget} style={{ position: 'absolute', inset: 0 }} />
          </>
        }
      />
      <div role="status">
        {limited && 'Zoom in further for fine detail before editing.'}
        {!tiles &&
          `Preview resolution: ${display.width} × ${display.height} pixels.`}
        {tileError && (
          <>
            Detail unavailable. Retry to resume editing.{' '}
            <Button size="sm" onClick={() => setTileError(false)}>
              Retry detail
            </Button>
          </>
        )}
      </div>
    </>
  )
}
