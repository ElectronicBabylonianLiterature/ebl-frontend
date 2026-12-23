import React from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { UnsupportedMediaResponseError } from 'fragmentarium/application/MediaRepository'
import MediaGalleryLoader from 'fragmentarium/ui/images/MediaGalleryLoader'
import {
  galleryServices,
  mediaFixture,
} from 'fragmentarium/ui/images/gallery.testSupport'
import { ApiError } from 'http/ApiClient'
import { fragmentFactory } from 'test-support/fragment-fixtures'

test.each([
  new UnsupportedMediaResponseError('Unsupported media response'),
  new ApiError('Media unavailable', {}, 503),
  new ApiError('Access denied', {}, 403),
  new ApiError('Missing status', {}),
  new Error('Network unavailable'),
])('retries via keyboard after %p', async (error: Error): Promise<void> => {
  const fragment = fragmentFactory.build({ number: 'K.1' })
  const services = galleryServices([mediaFixture({ caption: 'Obverse' })])
  const { findByFragment } = services.repository
  findByFragment.mockRejectedValueOnce(error)
  render(
    <MediaGalleryLoader fragment={fragment} services={services}>
      {(media): JSX.Element => <p>{media[0].caption}</p>}
    </MediaGalleryLoader>,
  )

  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent(error.message)
  expect(findByFragment).toHaveBeenCalledTimes(1)
  const retry = within(alert).getByRole('button', { name: 'Retry' })
  await userEvent.tab()
  expect(retry).toHaveFocus()
  await userEvent.keyboard('{Enter}')

  expect(await screen.findByText('Obverse')).toBeVisible()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  expect(findByFragment).toHaveBeenCalledTimes(2)
  expect(findByFragment).toHaveBeenLastCalledWith(
    'K.1',
    expect.any(AbortSignal),
  )
})
