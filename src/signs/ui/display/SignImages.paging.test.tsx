import { ApiError } from 'http/ApiClient'
import { MediaScopeContext } from 'auth/MediaScopeContext'
import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import SignImages from 'signs/ui/display/SignImages'
import {
  CroppedAnnotation,
  SignImagePage,
} from 'signs/domain/CroppedAnnotation'
import {
  croppedAnnotations,
  renderSignImages,
  signService,
} from 'signs/ui/display/signImages.testSupport'

jest.mock('signs/application/SignService')

beforeEach(() => {
  signService.getClusterVariants.mockClear()
})

it('ignores a second activation before the pending button is disabled', async () => {
  const pending = deferred<SignImagePage>()
  const more = jest.fn(() => pending.promise)
  signService.getCentroidImages.mockResolvedValueOnce({
    items: [croppedAnnotations[0]],
    more,
  })
  renderSignImages()
  const button = await screen.findByRole('button', {
    name: 'Load more sign images',
  })
  more.mockImplementationOnce(() => {
    fireEvent.click(button)
    return pending.promise
  })
  await userEvent.click(button)
  expect(more).toHaveBeenCalledTimes(1)
  expect(button).toBeDisabled()
  pending.resolve({ items: [croppedAnnotations[2]] })
  expect(await screen.findByTitle('Variant 1')).toBeInTheDocument()
  expect(button).not.toBeInTheDocument()
})

it('keeps an open cluster request across loading and appending another period', async () => {
  const cluster = deferred<SignImagePage>()
  const overview = deferred<SignImagePage>()
  const first = croppedAnnotations[0]
  signService.getCentroidImages.mockResolvedValueOnce({
    items: [first],
    more: () => overview.promise,
  })
  signService.getClusterVariants.mockReturnValueOnce(cluster.promise)
  renderSignImages()
  await userEvent.click(
    await screen.findByRole('button', { name: /Unclassified/ }),
  )
  const signal = signService.getClusterVariants.mock.calls[0][3]
  await userEvent.click(screen.getByText('Load more sign images'))
  expect(signal?.aborted).toBe(false)
  overview.resolve({ items: [croppedAnnotations[2]] })
  expect(
    await screen.findByRole('button', { name: /Middle Assyrian/ }),
  ).toBeVisible()
  expect(signal?.aborted).toBe(false)
  expect(signService.getClusterVariants).toHaveBeenCalledTimes(1)
  cluster.resolve({
    items: [{ ...first, pcaClustering: undefined, fragmentNumber: 'K.123' }],
  })
  expect(await screen.findByText('K.123')).toBeInTheDocument()
})

it('requests just the new cluster when a page extends the open period', async () => {
  const [first, second] = croppedAnnotations
  signService.getCentroidImages.mockResolvedValueOnce({
    items: [first],
    more: async () => ({ items: [second] }),
  })
  signService.getClusterVariants
    .mockResolvedValueOnce({ items: [first], more: jest.fn() })
    .mockResolvedValueOnce({
      items: [{ ...second, pcaClustering: undefined, fragmentNumber: 'K.456' }],
    })
  renderSignImages()
  await userEvent.click(
    await screen.findByRole('button', { name: /Unclassified/ }),
  )
  const variants = await screen.findByText('Load more variants')
  await userEvent.click(screen.getByText('Load more sign images'))
  expect(await screen.findByText('K.456')).toBeInTheDocument()
  const ids = signService.getClusterVariants.mock.calls.map(([, id]) => id)
  expect(ids).toEqual(['cluster-1', 'cluster-3'])
  expect(screen.getByText('Load more variants')).toBe(variants)
})

it('loads more overview images on demand and keeps earlier results on retry', async () => {
  const more = jest
    .fn()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ items: [croppedAnnotations[2]] })
  signService.getCentroidImages.mockResolvedValueOnce({
    items: [croppedAnnotations[0]],
    more,
  })
  renderSignImages()
  const button = await screen.findByText('Load more sign images')
  expect(more).not.toHaveBeenCalled()
  await userEvent.click(button)
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load')
  expect(screen.getByTitle('Canonical 1')).toBeInTheDocument()
  await userEvent.click(button)
  expect(await screen.findByTitle('Variant 1')).toBeInTheDocument()
  expect(screen.queryByText('Load more sign images')).not.toBeInTheDocument()
})

it('shows cluster pages incrementally and cancels an outstanding continuation', async () => {
  const pending = deferred<{ items: CroppedAnnotation[] }>()
  const more = jest.fn().mockReturnValueOnce(pending.promise)
  const first = croppedAnnotations[0]
  signService.getCentroidImages.mockResolvedValueOnce({ items: [first] })
  signService.getClusterVariants.mockResolvedValueOnce({ items: [first], more })
  const { unmount } = renderSignImages()
  await userEvent.click(
    await screen.findByRole('button', { name: /Unclassified/ }),
  )
  await userEvent.click(await screen.findByText('Load more variants'))
  const signal = more.mock.calls[0][0]
  expect(signal.aborted).toBe(false)
  unmount()
  expect(signal.aborted).toBe(true)
  pending.resolve({ items: [] })
})

it('stops paging the previous sign when navigating in place', async () => {
  const delayed = deferred<void>()
  const more = jest.fn().mockImplementationOnce(async () => {
    await delayed.promise
    throw new Error('cancelled')
  })
  signService.getCentroidImages
    .mockResolvedValueOnce({ items: [croppedAnnotations[0]], more })
    .mockResolvedValueOnce({ items: [croppedAnnotations[2]] })
  const view = (name: string) => (
    <MemoryRouter>
      <SignImages signName={name} signService={signService} />
    </MemoryRouter>
  )
  const { rerender } = render(view('KU'))
  await userEvent.click(await screen.findByText('Load more sign images'))
  rerender(view('BAR'))
  expect(await screen.findByTitle('Variant 1')).toBeInTheDocument()
  expect(more.mock.calls[0][0].aborted).toBe(true)
  delayed.resolve()
  await delayed.promise
  expect(screen.queryByTitle('Canonical 1')).not.toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('clears private crops and cancels outstanding continuations when permissions change', async () => {
  const pending = deferred<{ items: CroppedAnnotation[] }>()
  const more = jest.fn().mockReturnValueOnce(pending.promise)
  signService.getCentroidImages
    .mockResolvedValueOnce({ items: [croppedAnnotations[0]], more })
    .mockResolvedValueOnce({ items: [] })
  const view = (scope: string) => (
    <MemoryRouter>
      <MediaScopeContext.Provider value={scope}>
        <SignImages signName="KU" signService={signService} />
      </MediaScopeContext.Provider>
    </MemoryRouter>
  )
  const { rerender } = render(view('privileged'))
  await userEvent.click(await screen.findByText('Load more sign images'))
  rerender(view('reduced'))
  expect(screen.queryByTitle('Canonical 1')).not.toBeInTheDocument()
  expect(more.mock.calls[0][0].aborted).toBe(true)
  pending.resolve({ items: croppedAnnotations })
  expect(await screen.findByText(/No sign images/)).toBeVisible()
  expect(screen.queryByTitle('Canonical 1')).not.toBeInTheDocument()
})

it.each([404, 409])(
  'keeps earlier pages available for retry on %i',
  async (status) => {
    signService.getCentroidImages.mockResolvedValueOnce({
      items: [croppedAnnotations[0]],
      more: jest.fn().mockRejectedValue(new ApiError('Missing', {}, status)),
    })
    renderSignImages()
    await userEvent.click(await screen.findByText('Load more sign images'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load')
    expect(screen.getByTitle('Canonical 1')).toBeInTheDocument()
    expect(screen.getByText('Load more sign images')).toBeEnabled()
  },
)

it.each([401, 403])(
  'clears previous pages on %i and retries from the start',
  async (status) => {
    signService.getCentroidImages
      .mockResolvedValueOnce({
        items: [croppedAnnotations[0]],
        more: jest
          .fn()
          .mockRejectedValue(new ApiError('Access changed', {}, status)),
      })
      .mockResolvedValueOnce({ items: [] })
    renderSignImages()
    await userEvent.click(await screen.findByText('Load more sign images'))
    expect(screen.queryByTitle('Canonical 1')).not.toBeInTheDocument()
    await userEvent.click(await screen.findByText('Retry sign images'))
    expect(await screen.findByText(/No sign images/)).toBeVisible()
  },
)

it('removes overview crops on denial without waiting for a stalled cluster', async () => {
  const pending = deferred<{ items: CroppedAnnotation[] }>()
  signService.getCentroidImages.mockResolvedValueOnce({
    items: croppedAnnotations.slice(0, 2),
  })
  signService.getClusterVariants
    .mockReturnValueOnce(pending.promise)
    .mockRejectedValueOnce(new ApiError('Denied', {}, 403))
  renderSignImages()
  await userEvent.click(
    await screen.findByRole('button', { name: /Unclassified/ }),
  )
  expect(await screen.findByText('Retry sign images')).toBeVisible()
  expect(screen.queryByTitle('Canonical 1')).not.toBeInTheDocument()
  expect(signService.getClusterVariants.mock.calls[0][3]?.aborted).toBe(true)
  pending.resolve({ items: [] })
})
