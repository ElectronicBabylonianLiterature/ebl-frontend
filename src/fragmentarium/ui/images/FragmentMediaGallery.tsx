import React from 'react'
import GalleryLoader from 'fragmentarium/ui/images/GalleryLoader'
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
    <GalleryLoader {...props}>
      {(media) => <MediaGallery {...props} media={media} />}
    </GalleryLoader>
  )
}
