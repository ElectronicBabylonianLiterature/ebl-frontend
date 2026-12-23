import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from 'http/ApiClient'
import {
  CroppedAnnotation,
  SignImagePage,
} from 'signs/domain/CroppedAnnotation'
import {
  croppedAnnotations,
  renderSignImages,
  signService,
} from 'signs/ui/display/signImages.testSupport'
import { deferred } from 'test-support/concurrencyLimiterHelpers'

jest.mock('signs/application/SignService')

const [first, second] = croppedAnnotations

function variant(
  centroid: CroppedAnnotation,
  fragmentNumber: string,
): CroppedAnnotation {
  return {
    ...centroid,
    annotationId: `variant-${fragmentNumber}`,
    fragmentNumber,
    pcaClustering: undefined,
  }
}

function requestedClusters(): string[] {
  return signService.getClusterVariants.mock.calls.map(([, id]) => id)
}

async function extendOpenPeriod(
  pending: Promise<SignImagePage>,
  more?: SignImagePage['more'],
): Promise<HTMLElement> {
  signService.getCentroidImages.mockResolvedValueOnce({
    items: [first],
    more: async () => ({ items: [second] }),
  })
  signService.getClusterVariants
    .mockReturnValueOnce(pending)
    .mockResolvedValueOnce({ items: [variant(second, 'K.456')], more })
  renderSignImages()
  const period = await screen.findByRole('button', { name: /Unclassified/ })
  await userEvent.click(period)
  expect(requestedClusters()).toEqual(['cluster-1'])
  const signal = signService.getClusterVariants.mock.calls[0][3]
  await userEvent.click(
    screen.getByRole('button', { name: 'Load more sign images' }),
  )
  expect(await screen.findByText('K.456')).toBeVisible()
  expect(requestedClusters()).toEqual(['cluster-1', 'cluster-3'])
  expect(signal?.aborted).toBe(false)
  return period
}

beforeEach(() => {
  signService.getClusterVariants.mockReset()
})

it('pages the new cluster while the first is pending', async () => {
  const pending = deferred<SignImagePage>()
  await extendOpenPeriod(pending.promise, async () => ({
    items: [variant(second, 'K.789')],
  }))
  await userEvent.click(
    screen.getByRole('button', { name: 'Load more variants' }),
  )
  expect(await screen.findByText('K.789')).toBeVisible()
  expect(signService.getClusterVariants.mock.calls[0][3]?.aborted).toBe(false)

  pending.resolve({ items: [variant(first, 'K.123')] })
  expect(await screen.findByText('K.123')).toBeVisible()
  expect(screen.getByText('K.456')).toBeVisible()
  expect(screen.getByText('K.789')).toBeVisible()
  expect(requestedClusters()).toEqual(['cluster-1', 'cluster-3'])
})

it('retries only the canceled cluster and ignores its late 403', async () => {
  const stale = deferred<void>()
  const period = await extendOpenPeriod(
    stale.promise.then(() => {
      throw new ApiError('Access changed', {}, 403)
    }),
  )
  await userEvent.click(period)
  expect(signService.getClusterVariants.mock.calls[0][3]?.aborted).toBe(true)
  signService.getClusterVariants.mockResolvedValueOnce({
    items: [variant(first, 'K.123')],
  })
  await userEvent.click(period)
  expect(await screen.findByText('K.123')).toBeVisible()

  await act(async () => {
    stale.resolve()
    await stale.promise
  })
  expect(screen.queryByText('Retry sign images')).not.toBeInTheDocument()
  expect(screen.queryByText(/Some variants could not/)).not.toBeInTheDocument()
  expect(screen.getByText('K.123')).toBeVisible()
  expect(screen.getByText('K.456')).toBeVisible()
  expect(requestedClusters()).toEqual(['cluster-1', 'cluster-3', 'cluster-1'])
})
