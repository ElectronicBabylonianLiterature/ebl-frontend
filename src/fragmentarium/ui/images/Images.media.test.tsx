import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import {
  galleryServices,
  imageBlob,
  mediaFixture,
} from 'fragmentarium/ui/images/gallery.testSupport'
import { UnsupportedMediaResponseError } from 'fragmentarium/application/MediaRepository'
import { ApiError } from 'http/ApiClient'

import {
  galleryElement,
  fragmentService,
} from 'fragmentarium/ui/images/Images.media.testSupport'

jest.mock('exif-js', () => ({ getData: jest.fn(), getTag: jest.fn() }))
test('shows migrated media through the production Images component', async () => {
  const services = galleryServices()
  render(galleryElement(undefined, services))
  expect(await screen.findByRole('tab', { name: 'Images' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  expect(await screen.findByAltText('Fragment K.1')).toBeVisible()
  expect(
    screen.queryByRole('button', { name: 'Legacy photo' }),
  ).not.toBeInTheDocument()
  expect(fragmentService.findPhoto).not.toHaveBeenCalled()
})

test.each([401, 403, 404, 409, 503])(
  'handles display HTTP %i without bypassing access checks',
  async (status) => {
    const services = galleryServices()
    services.binaryLoader.fetch.mockImplementation(
      async ({ representation }) => {
        if (representation === 'display')
          throw new ApiError('Display unavailable', {}, status)
        return imageBlob
      },
    )
    render(galleryElement(undefined, services))
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeVisible()
    const button = screen.queryByRole('button', { name: 'Legacy photo' })
    if (status === 503) expect(button).toBeVisible()
    else expect(button).not.toBeInTheDocument()
    expect(fragmentService.findPhoto).not.toHaveBeenCalled()
  },
)

test('offers a legacy photo when display bytes cannot decode', async () => {
  render(galleryElement())
  fireEvent.error(await screen.findByAltText('Fragment K.1'))
  await userEvent.click(
    await screen.findByRole('button', { name: 'Legacy photo' }),
  )
  expect(fragmentService.findPhoto).toHaveBeenCalledTimes(1)
})

test.each([true, false])(
  'shows a legacy-only photo without requesting the media list (gallery enabled=%s)',
  async (enabled) => {
    const services = galleryServices([])
    const fragment = fragmentFactory.build(
      {
        number: 'K.1',
        hasPhoto: true,
        mediaSummary: undefined,
        cdliImages: [],
      },
      { associations: { folios: [] } },
    )
    render(galleryElement(fragment, enabled ? services : null))

    expect(screen.getByRole('tab', { name: 'Photo' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(await screen.findByAltText('Fragment K.1')).toBeVisible()
    expect(services.repository.findByFragment).not.toHaveBeenCalled()
    expect(fragmentService.findPhoto).toHaveBeenCalledWith(
      fragment,
      expect.any(AbortSignal),
    )
  },
)

test('shows the legacy photo if the gallery has no migrated results', async () => {
  render(galleryElement(undefined, galleryServices([])))

  expect(await screen.findByAltText('Fragment K.1')).toBeVisible()
  expect(fragmentService.findPhoto).toHaveBeenCalledTimes(1)
})

test.each([401, 403])(
  'does not fall back to legacy after HTTP %s',
  async (status) => {
    const services = galleryServices()
    services.repository.findByFragment.mockRejectedValue(
      new ApiError('Media access denied', {}, status),
    )
    render(galleryElement(undefined, services))
    expect(await screen.findByText('Media access denied')).toBeVisible()
    expect(fragmentService.findPhoto).not.toHaveBeenCalled()
    expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
  },
)

test.each(['PHOTO', 'COPY'] as const)(
  'shows a new-only %s with legacy hasPhoto=false',
  async (type) => {
    const fragment = fragmentFactory.build({
      number: 'K.2',
      hasPhoto: false,
      mediaSummary: { count: 1, types: [type] },
    })
    render(galleryElement(fragment, galleryServices([mediaFixture({ type })])))
    expect(await screen.findByRole('tab', { name: 'Images' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    expect(await screen.findByAltText('Fragment K.2')).toBeVisible()
    expect(fragmentService.findPhoto).not.toHaveBeenCalled()
  },
)

test('reports empty new-only media without invoking a nonexistent legacy photo', async () => {
  const fragment = fragmentFactory.build({
    hasPhoto: false,
    mediaSummary: { count: 1, types: ['COPY'] },
  })
  render(galleryElement(fragment, galleryServices([])))
  expect(await screen.findByText('No images available.')).toBeVisible()
  expect(fragmentService.findPhoto).not.toHaveBeenCalled()
})

test('drops the previous session gallery immediately when the service scope changes', async () => {
  const first = {
    ...galleryServices([mediaFixture({ caption: 'Private original' })]),
    sessionKey: 'first',
  }
  const second = { ...galleryServices(), sessionKey: 'second' }
  second.repository.findByFragment.mockRejectedValue(
    new ApiError('Denied', {}, 403),
  )
  const { rerender } = render(galleryElement(undefined, first))
  await screen.findByAltText('Private original')
  rerender(galleryElement(undefined, second))
  expect(screen.queryByAltText('Private original')).not.toBeInTheDocument()
  expect(await screen.findByText('Denied')).toBeVisible()
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
})

const { original } = mediaFixture().representations
test.each([
  ['Copy 1', mediaFixture({ type: 'COPY' })],
  [
    'Photo 1',
    mediaFixture({
      representations: {
        original,
        thumbnails: {},
      },
    }),
  ],
] as const)(
  'keeps the legacy photo accessible beside %s without a photo display',
  async (name, item) => {
    render(galleryElement(undefined, galleryServices([item])))
    expect(await screen.findByRole('button', { name })).toBeVisible()
    expect(fragmentService.findPhoto).not.toHaveBeenCalled()
    const legacyPhoto = screen.getByRole('button', { name: 'Legacy photo' })
    await userEvent.click(legacyPhoto)
    expect(legacyPhoto).toHaveAttribute('aria-pressed', 'true')
    expect(await screen.findByAltText('Fragment K.1')).toBeVisible()
    expect(fragmentService.findPhoto).toHaveBeenCalledTimes(1)
  },
)

test('does not offer a legacy photo for a new-only photo', async () => {
  const fragment = fragmentFactory.build({
    hasPhoto: false,
    mediaSummary: { count: 1, types: ['PHOTO'] },
  })
  render(galleryElement(fragment))
  await screen.findByAltText(`Fragment ${fragment.number}`)
  expect(
    screen.queryByRole('button', { name: 'Legacy photo' }),
  ).not.toBeInTheDocument()
})

test('does not request new-only photos through the legacy endpoint with gallery disabled', () => {
  const fragment = fragmentFactory.build({
    hasPhoto: false,
    folios: [],
    cdliImages: [],
    mediaSummary: { count: 1, types: ['PHOTO'] },
  })
  render(galleryElement(fragment, null))
  expect(screen.queryByRole('tab', { name: 'Images' })).not.toBeInTheDocument()
  expect(fragmentService.findPhoto).not.toHaveBeenCalled()
})

test('keeps unsupported response diagnostics and shows the legacy photo', async () => {
  const services = galleryServices()
  services.repository.findByFragment.mockRejectedValue(
    new UnsupportedMediaResponseError('Unsupported media response'),
  )
  render(galleryElement(undefined, services))
  expect(await screen.findByText('Unsupported media response')).toBeVisible()
  expect(await screen.findByAltText('Fragment K.1')).toBeVisible()
  expect(fragmentService.findPhoto).toHaveBeenCalledTimes(1)
})

test.each([undefined, { count: 0, types: [] }])(
  'does not request images when the fragment has no available media: %p',
  (mediaSummary) => {
    const services = galleryServices([])
    render(
      galleryElement(
        fragmentFactory.build({
          hasPhoto: false,
          mediaSummary,
          folios: [],
          cdliImages: [],
        }),
        services,
      ),
    )
    expect(
      screen.queryByRole('tab', { name: 'Images' }),
    ).not.toBeInTheDocument()
    expect(services.repository.findByFragment).not.toHaveBeenCalled()
    expect(fragmentService.findPhoto).not.toHaveBeenCalled()
  },
)
