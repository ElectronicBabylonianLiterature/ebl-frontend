import React from 'react'
import AnnotationSession from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSession.testSupport'
import { render, RenderResult } from '@testing-library/react'
import ResizeObserver from 'resize-observer-polyfill'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import FragmentService from 'fragmentarium/application/FragmentService'
import SignService from 'signs/application/SignService'
import { galleryServices } from 'fragmentarium/ui/images/gallery.testSupport'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import Annotator from 'fragmentarium/ui/image-annotation/Annotator'
global.ResizeObserver = ResizeObserver
jest.mock('fragmentarium/application/FragmentService')
jest.mock('signs/application/SignService')
export const fragmentService = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()
const signService = new (SignService as jest.Mock<jest.Mocked<SignService>>)()
export const initial = {
  fragmentNumber: 'K.1',
  mediaId: 'photo',
  revision: 'one',
  textRevision: 'a'.repeat(64),
  annotationRevision: 0,
  annotations: [],
}
beforeEach(() => {
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview')
  fragmentService.fetchFreshFragment.mockResolvedValue(
    fragmentFactory.build({
      number: 'K.1',
      textRevision: initial.textRevision,
    }),
  )
  fragmentService.findAnnotations.mockResolvedValue(initial)
  signService.associateSigns.mockResolvedValue([])
})
afterEach(() => jest.restoreAllMocks())

export function renderPreview(
  media: ReturnType<typeof galleryServices>,
): RenderResult {
  return render(
    <MediaGalleryContext.Provider value={media}>
      <Annotator
        number="K.1"
        fragmentService={fragmentService}
        signService={signService}
      />
    </MediaGalleryContext.Provider>,
    { wrapper: AnnotationSession },
  )
}
