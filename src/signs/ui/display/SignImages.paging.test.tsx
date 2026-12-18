import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import SignImages from 'signs/ui/display/SignImages'
import { CroppedAnnotation } from 'signs/domain/CroppedAnnotation'
import {
  croppedAnnotations,
  renderSignImages,
  signService,
} from 'signs/ui/display/signImages.testSupport'

jest.mock('signs/application/SignService')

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
