import React, { useContext, useEffect, useState } from 'react'
import { isNotFoundError } from 'http/ApiClient'
import {
  MediaGalleryContext,
  MediaGalleryServices,
} from 'fragmentarium/application/MediaGalleryContext'
import { Fragment } from 'fragmentarium/domain/fragment'
import {
  getMediaSummaryThumbnail,
  ThumbnailSizes,
  ThumbnailSize,
} from 'fragmentarium/domain/media'
import { fragmentMediaThumbnailUrl } from 'fragmentarium/infrastructure/mediaUrls'
import SummaryThumbnail from 'fragmentarium/ui/search/SummaryThumbnail'

function LoadedThumbnail({
  fragmentNumber,
  mediaId,
  size,
  services,
  linked,
  fallback,
}: {
  fragmentNumber: string
  mediaId: string
  size: ThumbnailSize
  services: MediaGalleryServices
  linked: boolean
  fallback: React.ReactNode
}): JSX.Element {
  const [image, setImage] = useState<Blob | null>(null)
  const [missing, setMissing] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    setImage(null)
    setMissing(false)
    services.binaryLoader
      .fetch(
        { fragmentNumber, mediaId, representation: size },
        controller.signal,
      )
      .then((blob) => {
        if (!controller.signal.aborted) {
          setImage(blob)
        }
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted && isNotFoundError(error)) {
          setMissing(true)
        }
      })
    return (): void => controller.abort()
  }, [fragmentNumber, mediaId, size, services])
  if (missing) {
    return <>{fallback}</>
  }
  return (
    <SummaryThumbnail
      fragmentNumber={fragmentNumber}
      thumbnailPath={null}
      image={image}
      linked={linked}
    />
  )
}

export default function MediaSummaryThumbnail({
  fragment,
  fallback,
  linked = true,
}: {
  fragment: Fragment
  fallback: React.ReactNode
  linked?: boolean
}): JSX.Element {
  const services = useContext(MediaGalleryContext)
  const primary = fragment.mediaSummary?.primary
  const thumbnailUrl = getMediaSummaryThumbnail(fragment.mediaSummary)?.url
  const mediaId = primary?.thumbnail
    ? primary.id
    : thumbnailUrl?.match(/^\/media\/([^/]+)\//)?.[1]
  const size =
    mediaId &&
    ThumbnailSizes.find(
      (candidate) =>
        fragmentMediaThumbnailUrl(fragment.number, mediaId, candidate) ===
        thumbnailUrl,
    )
  return services && mediaId && size ? (
    <LoadedThumbnail
      key={`${services.sessionKey}:${fragment.number}:${mediaId}:${size}`}
      fragmentNumber={fragment.number}
      mediaId={mediaId}
      size={size}
      services={services}
      linked={linked}
      fallback={fallback}
    />
  ) : (
    <>{fallback}</>
  )
}
