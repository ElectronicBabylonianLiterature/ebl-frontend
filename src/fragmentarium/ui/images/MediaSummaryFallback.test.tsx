import React from 'react'
import { render, screen } from '@testing-library/react'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import { normalizeMediaSummary } from 'fragmentarium/infrastructure/mediaSummaryMapper'
import MediaSummaryThumbnail from 'fragmentarium/ui/images/MediaSummaryThumbnail'
import { hasFragmentCardThumbnail } from 'fragmentarium/ui/search/FragmentCardThumbnail'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import {
  galleryServices,
  mediaId,
} from 'fragmentarium/ui/images/gallery.testSupport'

function renderSummary(
  number: string,
  thumbnailMediaId?: string,
  primary?: object,
) {
  const services = galleryServices()
  const mediaSummary = normalizeMediaSummary({
    count: primary ? 2 : 1,
    types: ['PHOTO'],
    ...(primary ? { primary } : {}),
    thumbnailMediaId,
    thumbnail: {
      url: `/media/${mediaId}/thumbnail/small?fragment=K.1`,
      mimeType: 'image/jpeg',
      width: 240,
      height: 180,
    },
  })
  const fragment = fragmentFactory.build({
    number,
    hasPhoto: false,
    mediaSummary: mediaSummary ?? undefined,
  })
  render(
    <MediaGalleryContext.Provider value={services}>
      <MediaSummaryThumbnail fragment={fragment} />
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
    expect(fragment.mediaSummary?.fallbackThumbnail?.thumbnail).toMatchObject({
      width: 240,
      height: 180,
    })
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
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
})
