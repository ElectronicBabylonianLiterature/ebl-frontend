import React from 'react'
import type { Fragment } from 'fragmentarium/domain/fragment'
import MediaSummaryThumbnail from 'fragmentarium/ui/images/MediaSummaryThumbnail'

export function hasFragmentCardThumbnail(fragment: Fragment): boolean {
  return Boolean(
    fragment.mediaSummary?.primary?.thumbnail ??
    fragment.mediaSummary?.fallbackThumbnail,
  )
}

export default function FragmentCardThumbnail({
  fragment,
  linked,
}: {
  fragment: Fragment
  linked?: boolean
}): JSX.Element {
  return <MediaSummaryThumbnail fragment={fragment} linked={linked} />
}
