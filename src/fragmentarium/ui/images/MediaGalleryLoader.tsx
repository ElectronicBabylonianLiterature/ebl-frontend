import React from 'react'
import withData from 'http/withData'
import type { Fragment } from 'fragmentarium/domain/fragment'
import type { MediaResource } from 'fragmentarium/domain/media'
import type { MediaGalleryServices } from 'fragmentarium/application/MediaGalleryContext'

interface Props {
  fragment: Fragment
  services: MediaGalleryServices
  children: (media: readonly MediaResource[]) => JSX.Element
}

export default withData<Props, object, readonly MediaResource[]>(
  ({ data, children }) =>
    data.length ? children(data) : <p>No images available.</p>,
  async ({ fragment, services }, signal) =>
    services.repository.findByFragment(fragment.number, signal),
  {
    watch: ({ fragment, services }) => [fragment.number, services],
    retry: true,
  },
)
