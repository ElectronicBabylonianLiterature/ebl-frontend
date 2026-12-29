import React from 'react'
import { Button } from 'react-bootstrap'
import ReactMarkdown from 'react-markdown'
import ErrorAlert from 'common/errors/ErrorAlert'
import type { Fragment } from 'fragmentarium/domain/fragment'
import {
  canPreviewOriginalInline,
  originalRasterPixels,
  OriginalMediaRepresentation,
  MediaResource,
} from 'fragmentarium/domain/media'
import type MediaBinaryLoader from 'fragmentarium/application/MediaBinaryLoader'
import MediaPreview from 'fragmentarium/ui/images/MediaPreview'
import { requiresMediaRefresh } from 'http/mediaErrors'
import PreviewFailure from 'fragmentarium/ui/images/PreviewFailure'
import MediaReferences from 'fragmentarium/ui/images/MediaReferences'
import useMediaDownload from 'fragmentarium/ui/images/useMediaDownload'

function previewUnavailableMessage(
  original: OriginalMediaRepresentation,
): string {
  const pixels = originalRasterPixels(original)
  return pixels === undefined
    ? 'No preview available.'
    : `This original is too large to preview here (${(pixels / 1_000_000).toFixed(1)} MP).`
}

export default function MediaViewer({
  fragment,
  media,
  binaryLoader,
  onRefresh,
  missingTile,
}: {
  fragment: Fragment
  media: MediaResource
  binaryLoader: MediaBinaryLoader
  missingTile?: boolean
  onRefresh?: (mediaId: string, missingTile?: boolean) => void
}): JSX.Element {
  const { download, loadOriginal, downloading, error } = useMediaDownload(
    fragment.number,
    media,
    binaryLoader,
  )
  const { original, display } = media.representations
  if (requiresMediaRefresh(error)) {
    return (
      <PreviewFailure
        error={error}
        mediaId={media.id}
        onRefresh={onRefresh}
        onRetry={() => download()}
        onDownload={download}
      />
    )
  }
  const representation = display
    ? 'display'
    : canPreviewOriginalInline(original)
      ? 'original'
      : null
  const revision =
    representation === 'original' || original.annotationReady
      ? (original.revision ?? media.representations.tiles?.revision)
      : media.representations.tiles?.revision
  return (
    <article aria-label={media.caption ?? `${media.type} ${fragment.number}`}>
      {representation ? (
        <MediaPreview
          key={revision}
          revision={revision}
          missingTile={missingTile}
          onRefresh={onRefresh}
          fragmentNumber={fragment.number}
          representations={media.representations}
          mediaId={media.id}
          representation={representation}
          binaryLoader={binaryLoader}
          description={media.caption ?? `Fragment ${fragment.number}`}
          onDownload={download}
          loadOriginal={loadOriginal}
          attribution={media.attribution}
        />
      ) : (
        <p>
          {previewUnavailableMessage(original)}{' '}
          <Button onClick={() => download()} disabled={downloading}>
            Download original
          </Button>
        </p>
      )}
      {downloading && <p role="status">Downloading original…</p>}
      <ErrorAlert error={error} />
      <footer className="Photo__copyright">
        {media.caption && <p>{media.caption}</p>}
        {media.attribution && <p>{media.attribution}</p>}
        <MediaReferences
          media={media}
          fragmentReferences={fragment.references}
        />
        <small>
          <ReactMarkdown>{fragment.museum.copyright ?? ''}</ReactMarkdown>
        </small>
      </footer>
    </article>
  )
}
