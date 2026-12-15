import React from 'react'
import { ApiError } from 'http/ApiClient'
import { UnsupportedMediaResponseError } from 'fragmentarium/application/MediaRepository'
import withData from 'http/withData'
import type { Fragment } from 'fragmentarium/domain/fragment'
import type { MediaResource } from 'fragmentarium/domain/media'
import type { MediaGalleryServices } from 'fragmentarium/application/MediaGalleryContext'
import MediaGallery from 'fragmentarium/ui/images/MediaGallery'

interface Props {
  fragment: Fragment
  services: MediaGalleryServices
  legacyPhoto?: React.ReactNode
}

export default withData<Props, object, readonly MediaResource[]>(
  ({ data, fragment, services, legacyPhoto }) =>
    data.length > 0 ? (
      <MediaGallery
        fragment={fragment}
        media={data}
        services={services}
        legacyPhoto={
          data.some(
            ({ type, representations }) =>
              type === 'PHOTO' && representations.display,
          )
            ? undefined
            : legacyPhoto
        }
      />
    ) : (
      <>{legacyPhoto ?? <p>No images available.</p>}</>
    ),
  ({ fragment, services }, signal) =>
    services.repository.findByFragment(fragment.number, signal),
  {
    watch: ({ fragment, services }) => [fragment.number, services],
    retry: true,
    errorFallback: ({ legacyPhoto }, error) =>
      error instanceof UnsupportedMediaResponseError ||
      (error instanceof ApiError &&
        error.status !== undefined &&
        error.status >= 500 &&
        error.status < 600)
        ? legacyPhoto
        : null,
  },
)
