import React, { useCallback, useEffect, useState } from 'react'
import { Button } from 'react-bootstrap'
import withData from 'http/withData'
import PreviewFailure, {
  requiresMediaRefresh,
} from 'fragmentarium/ui/images/PreviewFailure'
import type MediaBinaryLoader from 'fragmentarium/application/MediaBinaryLoader'
import type { MediaBinaryRequest } from 'fragmentarium/application/MediaBinaryLoader'
import {
  canPreviewOriginalInline,
  isRasterMediaMimeType,
  MediaRepresentations,
  nativePreviewWidth,
} from 'fragmentarium/domain/media'
import MediaTileLayer from 'fragmentarium/ui/images/MediaTileLayer'
import RasterImageViewer from 'fragmentarium/ui/images/RasterImageViewer'
import useExifArtist from 'fragmentarium/ui/images/useExifArtist'

interface PreviewProps extends MediaBinaryRequest {
  representations?: MediaRepresentations
  binaryLoader: MediaBinaryLoader
  description: string
  loadOriginal?: () => Promise<Blob>
  onDownload: (original?: Blob) => void
  missingTile?: boolean
  onRefresh?: (mediaId: string, missingTile?: boolean) => void
  attribution?: string
}

interface AttemptProps extends PreviewProps {
  onFailure: (error: Error) => void
}

async function fetchRaster(
  {
    binaryLoader,
    fragmentNumber,
    mediaId,
    representation,
    revision,
    onFailure,
  }: AttemptProps,
  signal: AbortSignal,
): Promise<Blob> {
  try {
    const blob = await binaryLoader.fetch(
      { fragmentNumber, mediaId, representation, revision },
      signal,
    )
    return checkedRaster(blob)
  } catch (error) {
    if (
      !signal.aborted &&
      error instanceof Error &&
      (representation === 'display' || requiresMediaRefresh(error))
    ) {
      onFailure(error)
    }
    throw error
  }
}

function checkedRaster(blob: Blob): Blob {
  if (!isRasterMediaMimeType(blob.type) || !blob.size) {
    throw new Error('This image cannot be displayed safely.')
  }
  return blob
}

type Detail = 'idle' | 'loading' | 'failed' | Blob

function LoadedPreview(props: AttemptProps & { data: Blob }): JSX.Element {
  const {
    data,
    fragmentNumber,
    loadOriginal,
    description,
    onDownload,
    onFailure,
    onRefresh,
    mediaId,
    attribution,
    representation,
    representations,
  } = props
  const tiles = representations?.tiles
  const [limited, setLimited] = useState(false)
  const [tileError, setTileError] = useState(props.missingTile ?? false)
  const showTileError = useCallback(
    (error?: Error) => {
      if (requiresMediaRefresh(error)) {
        if (error.status === 404 && onRefresh) onRefresh(mediaId, true)
        else onFailure(error)
      } else {
        setTileError(true)
      }
    },
    [onFailure, onRefresh, mediaId],
  )
  const [detail, setDetail] = useState<Detail>('idle')
  const original =
    representation === 'original'
      ? data
      : detail instanceof Blob
        ? detail
        : undefined
  const canLoad =
    representation === 'display' &&
    loadOriginal &&
    representations &&
    canPreviewOriginalInline(representations.original)
  const artist = useExifArtist(!attribution ? original : undefined)
  const dimensions = original
    ? representations?.original
    : representations?.display

  useEffect(() => {
    if (!canLoad || !loadOriginal || detail !== 'loading') return
    let current = true
    loadOriginal()
      .then(checkedRaster)
      .then(
        (blob) => {
          if (current) setDetail(blob)
        },
        (error: Error) => {
          if (!current) return
          if (requiresMediaRefresh(error)) onFailure(error)
          else setDetail('failed')
        },
      )
    return () => {
      current = false
    }
  }, [loadOriginal, canLoad, detail, onFailure])

  const loadOnZoom = (): void => setDetail('loading')
  return (
    <>
      <RasterImageViewer
        nativeWidth={nativePreviewWidth(representations)}
        detailLayer={
          tiles && !tileError && representations?.display?.width ? (
            <MediaTileLayer
              tiles={tiles}
              previewWidth={representations.display.width}
              binaryLoader={props.binaryLoader}
              fragmentNumber={fragmentNumber}
              mediaId={props.mediaId}
              onError={showTileError}
              onLimit={setLimited}
            />
          ) : undefined
        }
        image={original ?? data}
        fileName={fragmentNumber}
        description={description}
        onDownload={() => onDownload(original)}
        onZoomIn={canLoad && detail === 'idle' ? loadOnZoom : undefined}
        onImageError={
          detail instanceof Blob ? () => setDetail('failed') : undefined
        }
        openLabel={
          original
            ? 'Open full resolution in new tab'
            : 'Open preview in new tab'
        }
      />
      <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
        <small aria-live="polite">
          {original ? 'Full resolution' : 'Preview'}
          {dimensions?.width &&
            dimensions.height &&
            ` · ${dimensions.width} × ${dimensions.height} px`}
          {tiles &&
            !tileError &&
            !limited &&
            ` · Zoom detail up to ${tiles.width} × ${tiles.height} px`}
          {limited &&
            !tileError &&
            ' · Detail limited. Zoom in to see more detail.'}
          {tileError && ' · Detail unavailable. Showing preview.'}
          {detail === 'loading' && ' · Loading full resolution…'}
          {detail === 'failed' && ' · Could not load full resolution.'}
        </small>
        {tileError && (
          <Button
            size="sm"
            variant="outline-primary"
            onClick={() => setTileError(false)}
          >
            Retry detail
          </Button>
        )}
        {!original && canLoad && detail !== 'loading' && (
          <Button
            size="sm"
            variant="outline-primary"
            onClick={() => setDetail('loading')}
          >
            {detail === 'failed'
              ? 'Retry full resolution'
              : 'View full resolution'}
          </Button>
        )}
        {!original && !canLoad && representations && (
          <Button
            size="sm"
            variant="outline-primary"
            onClick={() => onDownload()}
          >
            Download original
          </Button>
        )}
      </div>
      {artist && <p>Photograph by {artist}</p>}
    </>
  )
}

const PreviewAttempt = withData<AttemptProps, object, Blob>(
  LoadedPreview,
  fetchRaster,
  {
    watch: ({ fragmentNumber, mediaId, representation, binaryLoader }) => [
      fragmentNumber,
      mediaId,
      representation,
      binaryLoader,
    ],
    retry: true,
  },
)

export default function MediaPreview(props: PreviewProps): JSX.Element {
  const [failure, setFailure] = useState<Error>()
  return failure ? (
    <PreviewFailure
      error={failure}
      onRetry={() => setFailure(undefined)}
      onRefresh={props.onRefresh}
      mediaId={props.mediaId}
      onDownload={props.onDownload}
    />
  ) : (
    <PreviewAttempt {...props} onFailure={setFailure} />
  )
}
