import React from 'react'
import { ApiError } from 'http/ApiClient'
import { UnsupportedMediaResponseError } from 'fragmentarium/application/MediaRepository'
import withData from 'http/withData'
import type { Fragment } from 'fragmentarium/domain/fragment'
import type { MediaResource } from 'fragmentarium/domain/media'
import type { MediaGalleryServices } from 'fragmentarium/application/MediaGalleryContext'
import ErrorAlert from 'common/errors/ErrorAlert'

interface Props {
  fragment: Fragment
  services: MediaGalleryServices
  legacyPhoto?: React.ReactNode
  children: (media: readonly MediaResource[]) => JSX.Element
}

export function canRecoverMedia(error: unknown): boolean {
  return (
    error instanceof UnsupportedMediaResponseError ||
    (error instanceof ApiError &&
      error.status !== undefined &&
      error.status >= 500 &&
      error.status < 600)
  )
}

const GalleryRequest = withData<
  Props & { retry: () => void },
  object,
  readonly MediaResource[] | Error
>(
  ({ data, children, legacyPhoto, retry }) => {
    if (data instanceof Error)
      return (
        <>
          <ErrorAlert error={data} onRetry={retry} />
          {legacyPhoto}
        </>
      )
    return data.length ? (
      children(data)
    ) : (
      <>{legacyPhoto ?? <p>No images available.</p>}</>
    )
  },
  async ({ fragment, services }, signal) => {
    try {
      return await services.repository.findByFragment(fragment.number, signal)
    } catch (error) {
      if (error instanceof Error && canRecoverMedia(error)) return error
      throw error
    }
  },
  {
    watch: ({ fragment, services }) => [fragment.number, services],
    retry: true,
  },
)

export default function MediaGalleryLoader(props: Props): JSX.Element {
  const [attempt, setAttempt] = React.useState(0)
  return (
    <GalleryRequest
      key={attempt}
      {...props}
      retry={() => setAttempt((value) => value + 1)}
    />
  )
}
