import React from 'react'
import MediaGalleryLoader from 'fragmentarium/ui/images/MediaGalleryLoader'
import type { Fragment } from 'fragmentarium/domain/fragment'
import type { MediaGalleryServices } from 'fragmentarium/application/MediaGalleryContext'
import MediaGallery from 'fragmentarium/ui/images/MediaGallery'

interface Props {
  fragment: Fragment
  services: MediaGalleryServices
  legacyPhoto?: React.ReactNode
}

export default function FragmentMediaGallery(props: Props): JSX.Element {
  return (
    <MediaGalleryLoader {...props}>
      {(media) => <MediaGallery {...props} media={media} />}
    </MediaGalleryLoader>
  )
}
