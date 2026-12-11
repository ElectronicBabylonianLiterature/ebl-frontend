import React from 'react'
import type { Fragment } from 'fragmentarium/domain/fragment'
import MediaSummaryThumbnail from 'fragmentarium/ui/images/MediaSummaryThumbnail'

export default function FragmentCardThumbnail({
  fragment,
  linked = true,
}: {
  fragment: Fragment
  linked?: boolean
}): JSX.Element {
  return (
    <MediaSummaryThumbnail
      fragment={fragment}
      fallback={null}
      linked={linked}
    />
  )
}
