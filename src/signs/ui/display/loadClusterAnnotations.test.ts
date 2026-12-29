import ConcurrencyLimiter from 'common/utils/ConcurrencyLimiter'
import { ApiError } from 'http/ApiClient'
import SignService from 'signs/application/SignService'
import { SignImagePage } from 'signs/domain/CroppedAnnotation'
import loadClusterAnnotations from 'signs/ui/display/loadClusterAnnotations'
import { deferred, settle } from 'test-support/concurrencyLimiterHelpers'
import { croppedAnnotationFactory } from 'test-support/cropped-annotation-fixtures'

jest.mock('signs/application/SignService')

function createSignService(): jest.Mocked<SignService> {
  return new (SignService as jest.Mock<jest.Mocked<SignService>>)()
}

test('loads one page per cluster, retaining continuations and omitting failures for preview fallback', async () => {
  const signService = createSignService()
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

test('shares four slots across batches and skips canceled queued clusters', async () => {
  const signService = createSignService()
  const pending = deferred<SignImagePage>()
  signService.getClusterVariants.mockReturnValue(pending.promise)
  const period = {
    signService,
    signName: 'BA',
    scriptAbbr: 'NA',
    limiter: new ConcurrencyLimiter(4),
  }
  const first = loadClusterAnnotations({
    ...period,
    clusterIds: ['a', 'b', 'c', 'd'],
  })
  const controller = new AbortController()
  const canceled = loadClusterAnnotations({
    ...period,
    clusterIds: ['e'],
    signal: controller.signal,
  })
  const appended = loadClusterAnnotations({ ...period, clusterIds: ['f'] })

  await settle()
  expect(signService.getClusterVariants).toHaveBeenCalledTimes(4)
  controller.abort()
  const page = { items: [croppedAnnotationFactory.build()] }
  pending.resolve(page)

  expect((await first).size).toBe(4)
  await expect(canceled).resolves.toEqual(new Map())
  await expect(appended).resolves.toEqual(new Map([['f', page]]))
  expect(signService.getClusterVariants).toHaveBeenCalledTimes(5)
})

test('drops earlier pages and a late denial after cancellation', async () => {
  const signService = createSignService()
  const pending = deferred<void>()
  signService.getClusterVariants
    .mockResolvedValueOnce({ items: [croppedAnnotationFactory.build()] })
    .mockImplementationOnce(async () => {
      await pending.promise
      throw new ApiError('Access denied', {}, 403)
    })
  const controller = new AbortController()
  const pages = loadClusterAnnotations({
    signService,
    signName: 'BA',
    scriptAbbr: 'NA',
    clusterIds: ['a', 'b'],
    signal: controller.signal,
  })
  await settle()
  expect(signService.getClusterVariants).toHaveBeenCalledTimes(2)
  controller.abort()
  pending.resolve()
  await expect(pages).resolves.toEqual(new Map())
})

test.each([401, 403])('propagates a current HTTP %i denial', async (status) => {
  const signService = createSignService()
  const denial = new ApiError('Access denied', {}, status)
  signService.getClusterVariants.mockRejectedValueOnce(denial)
  await expect(
    loadClusterAnnotations({
      signService,
      signName: 'BA',
      scriptAbbr: 'NA',
      clusterIds: ['a'],
      signal: new AbortController().signal,
    }),
  ).rejects.toBe(denial)
})
