import SignService from 'signs/application/SignService'
import loadClusterAnnotations from 'signs/ui/display/loadClusterAnnotations'
import { croppedAnnotationFactory } from 'test-support/cropped-annotation-fixtures'

jest.mock('signs/application/SignService')

test('loads one page per cluster, retaining continuations and omitting failures for preview fallback', async () => {
  const signService = new (SignService as jest.Mock<jest.Mocked<SignService>>)()
  const page = { items: [croppedAnnotationFactory.build()], more: jest.fn() }
  const empty = { items: [], more: jest.fn() }
  signService.getClusterVariants
    .mockResolvedValueOnce(page)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ items: [] })
    .mockResolvedValueOnce(empty)
  const signal = new AbortController().signal
  const pages = await loadClusterAnnotations({
    clusterIds: ['a', 'b', 'c', 'd'],
    signService,
    signName: 'BA',
    scriptAbbr: 'NA',
    signal,
  })
  expect(pages).toEqual(
    new Map([
      ['a', page],
      ['d', empty],
    ]),
  )
  expect(signService.getClusterVariants).toHaveBeenCalledWith(
    'BA',
    'a',
    'NA',
    signal,
  )
  expect(page.more).not.toHaveBeenCalled()
})
