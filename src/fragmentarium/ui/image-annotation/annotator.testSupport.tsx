import React from 'react'
import ResizeObserver from 'resize-observer-polyfill'
import FragmentService from 'fragmentarium/application/FragmentService'
import SignService from 'signs/application/SignService'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { annotations as boxes } from 'test-support/test-annotation'
import Annotation from 'fragmentarium/domain/annotation'
import Annotator from 'fragmentarium/ui/image-annotation/Annotator'

jest.mock('fragmentarium/application/FragmentService')
jest.mock('signs/application/SignService')
global.ResizeObserver = ResizeObserver
export const fragmentService = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()
export const signService = new (SignService as jest.Mock<
  jest.Mocked<SignService>
>)()
export const annotations = boxes.map(
  (box) => new Annotation({ ...box.geometry, width: 2 }, box.data),
)
export const binding = {
  fragmentNumber: 'K.1',
  mediaId: 'photo',
  revision: 'one',
}
export const initial = {
  ...binding,
  textRevision: 'a'.repeat(64),
  annotationRevision: 2,
  annotations: [],
}
export const editor = (
  <Annotator
    number="K.1"
    fragmentService={fragmentService}
    signService={signService}
  />
)
beforeEach(() => {
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview')
  fragmentService.fetchFreshFragment.mockResolvedValue(
    fragmentFactory.build({
      number: 'K.1',
      textRevision: initial.textRevision,
    }),
  )
  fragmentService.findAnnotations.mockImplementation(async (requested) => ({
    ...initial,
    ...requested,
  }))
  signService.associateSigns.mockResolvedValue([])
  fragmentService.generateAnnotations.mockResolvedValue({
    ...initial,
    annotations,
  })
})
afterEach(() => jest.restoreAllMocks())
