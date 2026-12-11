import React from 'react'
import { render, RenderResult, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import FragmentMediaGallery from 'fragmentarium/ui/images/FragmentMediaGallery'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { galleryServices } from 'fragmentarium/ui/images/gallery.testSupport'
import { ApiError } from 'http/ApiClient'

function renderFailure(error: Error): RenderResult & {
  services: ReturnType<typeof galleryServices>
  element: (sessionServices?: ReturnType<typeof galleryServices>) => JSX.Element
} {
  const services = galleryServices()
  services.repository.findByFragment.mockRejectedValue(error)
  const fragment = fragmentFactory.build({
    number: 'K.1',
    hasPhoto: true,
  })
  const element = (sessionServices = services): JSX.Element => (
    <FragmentMediaGallery fragment={fragment} services={sessionServices} />
  )
  return { ...render(element()), services, element }
}

test.each([500, 503])(
  'retains retry without legacy display during HTTP %s',
  async (status) => {
    const { services } = renderFailure(
      new ApiError('Media unavailable', {}, status),
    )
    expect(await screen.findByText('Media unavailable')).toBeVisible()
    expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Retry' })).toBeVisible()

    expect(
      screen.queryByRole('button', { name: 'Legacy photo' }),
    ).not.toBeInTheDocument()
    expect(services.repository.findByFragment).toHaveBeenCalledTimes(1)
  },
)

test.each([
  new ApiError('Media access denied', {}, 401),
  new ApiError('Media access denied', {}, 403),
  new ApiError('Missing HTTP status', {}),
  new ApiError('Invalid HTTP status', {}, 600),
  new Error('Network unavailable'),
])('does not offer legacy fallback for %p', async (error) => {
  renderFailure(error)

  expect(await screen.findByText(error.message)).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Legacy photo' }),
  ).not.toBeInTheDocument()
})

test('retries a server error and replaces the diagnostic after recovery', async () => {
  const { services } = renderFailure(new ApiError('Media unavailable', {}, 500))
  await screen.findByText('Media unavailable')
  services.repository.findByFragment.mockResolvedValue([])

  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))

  expect(await screen.findByText('No images available.')).toBeVisible()
  expect(screen.queryByText('Media unavailable')).not.toBeInTheDocument()
  expect(
    screen.queryByRole('button', { name: 'Retry' }),
  ).not.toBeInTheDocument()
  expect(services.repository.findByFragment).toHaveBeenCalledTimes(2)
})
