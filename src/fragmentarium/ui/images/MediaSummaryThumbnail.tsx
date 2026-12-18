import React, { useContext, useEffect, useState } from 'react'
import { isNotFoundError } from 'http/ApiClient'
import {
  MediaGalleryContext,
  MediaGalleryServices,
} from 'fragmentarium/application/MediaGalleryContext'
import { Fragment } from 'fragmentarium/domain/fragment'
import { ThumbnailSizes, ThumbnailSize } from 'fragmentarium/domain/media'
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
  const summary = fragment.mediaSummary
  const source = summary?.primary?.thumbnail
    ? summary.primary
    : summary?.fallbackThumbnail
  const size =
    source &&
    ThumbnailSizes.find(
      (candidate) =>
        (source === summary?.primary || candidate === 'small') &&
        fragmentMediaThumbnailUrl(fragment.number, source.id, candidate) ===
          source.thumbnail?.url,
    )
  return services && source && size ? (
    <LoadedThumbnail
      key={`${services.sessionKey}:${fragment.number}:${source.id}:${size}`}
      fragmentNumber={fragment.number}
      mediaId={source.id}
      size={size}
      services={services}
      linked={linked}
      fallback={fallback}
    />
  ) : (
    <>{fallback}</>
  )
}
