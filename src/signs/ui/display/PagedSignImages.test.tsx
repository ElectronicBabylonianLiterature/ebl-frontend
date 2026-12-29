import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError } from 'http/ApiClient'
import { SignImagePage } from 'signs/domain/CroppedAnnotation'
import PagedSignImages from 'signs/ui/display/PagedSignImages'
import { SignImageAccess } from 'signs/ui/display/signImageAccess'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import { croppedAnnotationFactory } from 'test-support/cropped-annotation-fixtures'

const first = croppedAnnotationFactory.build({ fragmentNumber: 'K.1' })
const second = croppedAnnotationFactory.build({ fragmentNumber: 'K.2' })

async function startPaging(
  more: NonNullable<SignImagePage['more']>,
  itemName: 'sign image' | 'variant' = 'sign image',
): Promise<{
  user: ReturnType<typeof userEvent.setup>
  button: HTMLElement
  status: HTMLElement
  deny: jest.Mock
  unmount: () => void
}> {
  const user = userEvent.setup()
  const deny = jest.fn()
  const { unmount } = render(
    <SignImageAccess.Provider value={deny}>
      <PagedSignImages first={{ items: [first], more }} itemName={itemName}>
        {(items) => (
          <ul>
            {items.map(({ annotationId, fragmentNumber }) => (
              <li key={annotationId}>{fragmentNumber}</li>
            ))}
          </ul>
        )}
      </PagedSignImages>
      <button type="button">Next section</button>
    </SignImageAccess.Provider>,
  )
  const button = screen.getByRole('button', { name: `Load more ${itemName}s` })
  const status = screen.getByRole('status')
  status.scrollIntoView = jest.fn()
  expect(status).toBeEmptyDOMElement()
  await user.tab()
  expect(button).toHaveFocus()
  await user.keyboard('{Enter}')
  return { user, button, status, deny, unmount }
}

it('keeps focus on the live status when Enter appends the last page', async () => {
  const pending = deferred<SignImagePage>()
  const more = jest.fn(() => pending.promise)
  const { user, button, status } = await startPaging(more)
  expect(status).toHaveFocus()
  expect(status).toHaveTextContent('Loading more sign images')
  await user.keyboard('{Enter}')
  expect(more).toHaveBeenCalledTimes(1)

  pending.resolve({ items: [second] })
  expect(await screen.findByText('K.2')).toBeVisible()
  expect(
    screen.getAllByRole('listitem').map((item) => item.textContent),
  ).toEqual(['K.1', 'K.2'])
  expect(button).not.toBeInTheDocument()
  expect(screen.getByRole('status')).toBe(status)
  expect(status).toHaveTextContent('2 sign images loaded. All pages loaded.')
  expect(status).toHaveFocus()
  expect(status.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' })
})

it('announces the retained count when the last page is empty', async () => {
  const { status } = await startPaging(async () => ({ items: [] }))
  expect(status).toHaveTextContent('1 sign image loaded. All pages loaded.')
  expect(status).toHaveFocus()
})

it.each([true, false])(
  'respects focus moved away while loading with another page available = %s',
  async (hasMore) => {
    const pending = deferred<SignImagePage>()
    const { user, status } = await startPaging(() => pending.promise)
    await user.tab()
    const next = screen.getByRole('button', { name: 'Next section' })
    expect(next).toHaveFocus()

    pending.resolve({
      items: [second],
      more: hasMore ? async () => ({ items: [] }) : undefined,
    })
    expect(await screen.findByText('K.2')).toBeVisible()
    expect(status).toHaveTextContent('2 sign images loaded.')
    expect(status.scrollIntoView).not.toHaveBeenCalled()
    expect(next).toHaveFocus()
  },
)

it('returns focus for a keyboard retry and the next page of variants', async () => {
  const more = jest
    .fn<Promise<SignImagePage>, [AbortSignal]>()
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({
      items: [second],
      more: async () => ({ items: [] }),
    })
  const { user, button, status } = await startPaging(more, 'variant')
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Could not load more variants',
  )
  expect(screen.getByText('K.1')).toBeVisible()
  expect(button).toHaveAccessibleName(/retry/i)
  expect(button).toHaveFocus()

  await user.keyboard('{Enter}')
  expect(await screen.findByText('K.2')).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(status).toHaveTextContent(/^2 variants loaded\.$/)
  expect(button).toHaveAccessibleName('Load more variants')
  expect(button).toHaveFocus()
})

it('ignores a late access denial after the pager unmounts', async () => {
  const pending = deferred<void>()
  const error = new ApiError('Denied', {}, 403)
  const response = pending.promise.then(() => {
    throw error
  })
  const more = jest.fn<Promise<SignImagePage>, [AbortSignal]>(() => response)
  const { deny, unmount } = await startPaging(more)
  unmount()
  expect(more.mock.calls[0][0].aborted).toBe(true)
  pending.resolve()
  await expect(response).rejects.toBe(error)
  expect(deny).not.toHaveBeenCalled()
})
