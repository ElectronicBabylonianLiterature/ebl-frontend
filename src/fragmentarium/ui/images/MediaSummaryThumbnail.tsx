import React, { useContext, useEffect, useState } from 'react'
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
}: {
  fragmentNumber: string
  mediaId: string
  size: ThumbnailSize
  services: MediaGalleryServices
  linked: boolean
}): JSX.Element {
  const [image, setImage] = useState<Blob | null>(null)
  useEffect(() => {
    const controller = new AbortController()
    setImage(null)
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
      .catch(() => {
        if (!controller.signal.aborted) setImage(null)
      })
    return (): void => controller.abort()
  }, [fragmentNumber, mediaId, size, services])
  return (
    <SummaryThumbnail
      fragmentNumber={fragmentNumber}
      image={image}
      linked={linked}
    />
  )
}

export default function MediaSummaryThumbnail({
  fragment,
  linked = true,
}: {
  fragment: Fragment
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
      key={JSON.stringify([
        services.sessionKey,
        fragment.number,
        source.id,
        size,
      ])}
      fragmentNumber={fragment.number}
      mediaId={source.id}
      size={size}
      services={services}
      linked={linked}
    />
  ) : (
    <></>
  )
}
