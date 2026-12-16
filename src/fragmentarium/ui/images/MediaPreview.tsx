import React, { useEffect, useState } from 'react'
import { Button } from 'react-bootstrap'
import withData from 'http/withData'
import type MediaBinaryLoader from 'fragmentarium/application/MediaBinaryLoader'
import type { MediaBinaryRequest } from 'fragmentarium/application/MediaBinaryLoader'
import {
  canPreviewOriginalInline,
  isRasterMediaMimeType,
  MediaRepresentations,
} from 'fragmentarium/domain/media'
import RasterImageViewer from 'fragmentarium/ui/images/RasterImageViewer'
import useExifArtist from 'fragmentarium/ui/images/useExifArtist'

interface PreviewProps extends MediaBinaryRequest {
  representations?: MediaRepresentations
  binaryLoader: MediaBinaryLoader
  description: string
  onDownload: (original?: Blob) => void
  attribution?: string
}

async function fetchRaster(
  {
    binaryLoader,
    fragmentNumber,
    mediaId,
    representation,
  }: MediaBinaryRequest & { binaryLoader: MediaBinaryLoader },
  signal: AbortSignal,
): Promise<Blob> {
  const blob = await binaryLoader.fetch(
    { fragmentNumber, mediaId, representation },
    signal,
  )
  if (!isRasterMediaMimeType(blob.type) || !blob.size) {
    throw new Error('This image cannot be displayed safely.')
  }
  return blob
}

type Detail = 'idle' | 'loading' | 'failed' | Blob

function LoadedPreview(props: PreviewProps & { data: Blob }): JSX.Element {
  const {
    data,
    fragmentNumber,
    mediaId,
    description,
    onDownload,
    attribution,
    representation,
    representations,
    binaryLoader,
  } = props
  const [detail, setDetail] = useState<Detail>('idle')
  const original =
    representation === 'original'
      ? data
      : detail instanceof Blob
        ? detail
        : undefined
  const canLoad =
    representation === 'display' &&
    representations &&
    canPreviewOriginalInline(representations.original)
  const artist = useExifArtist(!attribution ? original : undefined)
  const dimensions = original
    ? representations?.original
    : representations?.display

  // Keep the preview and the user's current pan and zoom while fetching detail.
  useEffect(() => {
    if (!canLoad || detail !== 'loading') return
    const controller = new AbortController()
    const { signal } = controller
    fetchRaster(
      { binaryLoader, fragmentNumber, mediaId, representation: 'original' },
      signal,
    ).then(
      (blob) => {
        if (!signal.aborted) setDetail(blob)
      },
      () => {
        if (!signal.aborted) setDetail('failed')
      },
    )
    return () => controller.abort()
  }, [binaryLoader, fragmentNumber, mediaId, canLoad, detail])

  const loadOnZoom = (): void =>
    setDetail((current) => (current === 'idle' ? 'loading' : current))
  return (
    <>
      <RasterImageViewer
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
          {detail === 'loading' && ' · Loading full resolution…'}
          {detail === 'failed' && ' · Could not load full resolution.'}
        </small>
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

export default withData<PreviewProps, object, Blob>(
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
