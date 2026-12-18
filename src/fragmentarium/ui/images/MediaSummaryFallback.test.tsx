import React from 'react'
import { render, screen } from '@testing-library/react'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import { normalizeMediaSummary } from 'fragmentarium/infrastructure/mediaSummaryMapper'
import MediaSummaryThumbnail from 'fragmentarium/ui/images/MediaSummaryThumbnail'
import { hasFragmentCardThumbnail } from 'fragmentarium/ui/search/FragmentCardThumbnail'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import {
  galleryServices,
  mediaFixture,
  mediaId,
} from 'fragmentarium/ui/images/gallery.testSupport'

function renderSummary(
  number: string,
  thumbnailMediaId?: string,
  primary?: object,
) {
  const services = galleryServices()
  const mediaSummary = normalizeMediaSummary({
    count: 2,
    types: ['PHOTO'],
    primary,
    thumbnailMediaId,
    thumbnail: mediaFixture().representations.thumbnails.small,
  })
  const fragment = fragmentFactory.build({
    number,
    hasPhoto: false,
    mediaSummary: mediaSummary ?? undefined,
  })
  render(
    <MediaGalleryContext.Provider value={services}>
      <MediaSummaryThumbnail
        fragment={fragment}
        fallback={<span>Legacy</span>}
      />
    </MediaGalleryContext.Provider>,
  )
  return { fragment, services }
}

test.each([undefined, { id: 'other', type: 'PHOTO' }])(
  'uses the authorized secondary thumbnail without changing primary %#',
  async (primary) => {
    jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:summary')
    const { fragment, services } = renderSummary('K.1', mediaId, primary)
    expect(fragment.mediaSummary?.primary).toEqual(primary)
    expect(hasFragmentCardThumbnail(fragment)).toBe(true)
    expect(await screen.findByAltText('Preview of K.1')).toBeVisible()
    expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
      { fragmentNumber: 'K.1', mediaId, representation: 'small' },
      expect.any(AbortSignal),
    )
  },
)

test.each([
  { number: 'K.1', id: undefined },
  { number: 'K.1', id: 'other' },
  { number: 'K.2', id: mediaId },
])('ignores an unbound or mismatched fallback %#', ({ number, id }) => {
  const { services } = renderSummary(number, id)
  expect(screen.getByText('Legacy')).toBeVisible()
  expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
})
