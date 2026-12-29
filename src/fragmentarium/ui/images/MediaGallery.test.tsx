import React from 'react'
import ResizeObserver from 'resize-observer-polyfill'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { saveAs } from 'file-saver'
import { ApiError } from 'http/ApiClient'
import type { MediaResource } from 'fragmentarium/domain/media'
import MediaGallery from 'fragmentarium/ui/images/MediaGallery'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import {
  galleryServices,
  imageBlob,
  mediaFixture,
} from 'fragmentarium/ui/images/gallery.testSupport'

jest.mock('file-saver', () => ({ saveAs: jest.fn() }))
global.ResizeObserver = ResizeObserver
const fragment = fragmentFactory.build({ number: 'K.1' })

beforeEach(() => {
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:gallery')
  jest.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
})

test('selects primary photos, preserves attribution and downloads originals', async () => {
  const media = [
    mediaFixture({ id: 'copy', type: 'COPY', isPrimary: true }),
    mediaFixture({
      id: 'photo',
      isPrimary: true,
      caption: 'Obverse',
      attribution: 'Photographer credit',
    }),
  ]
  const services = galleryServices(media)
  render(<MediaGallery fragment={fragment} media={media} services={services} />)
  expect(await screen.findByAltText('Obverse')).toBeVisible()
  expect(screen.getByText('Photographer credit')).toBeVisible()
  expect(screen.getByText(/The Trustees/)).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Download' }))
  await waitFor(() =>
    expect(saveAs).toHaveBeenCalledWith(imageBlob, 'eBL-K.1-photo.jpeg'),
  )
  expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
    { fragmentNumber: 'K.1', mediaId: 'photo', representation: 'original' },
    expect.any(AbortSignal),
  )
})

test('selects another image and releases previous object URLs', async () => {
  const media = [mediaFixture({ id: 'first' }), mediaFixture({ id: 'second' })]
  const services = galleryServices(media)
  render(<MediaGallery fragment={fragment} media={media} services={services} />)
  await screen.findByAltText('Fragment K.1')
  expect(screen.getByRole('button', { name: 'Photo 1' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await userEvent.click(screen.getByRole('button', { name: 'Photo 2' }))
  expect(
    await screen.findByRole('button', { name: 'Photo 2' }),
  ).toHaveAttribute('aria-pressed', 'true')
  expect(screen.getByRole('button', { name: 'Photo 1' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await waitFor(() =>
    expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
      { fragmentNumber: 'K.1', mediaId: 'second', representation: 'display' },
      expect.any(AbortSignal),
    ),
  )
  expect(URL.revokeObjectURL).toHaveBeenCalled()
})

function displayPhoto(
  revision: string,
  annotationReady: boolean,
): MediaResource {
  const { original, display } = mediaFixture().representations
  return mediaFixture({
    attribution: `Credit for ${revision}`,
    representations: {
      original: { ...original, revision, annotationReady },
      display,
      thumbnails: {},
    },
  })
}

test('refreshes a replaced non-tiled photo before showing its new display and credit', async () => {
  const services = galleryServices([displayPhoto('new', true)])
  services.binaryLoader.fetch.mockRejectedValueOnce(
    new ApiError('Replaced', {}, 409),
  )
  render(
    <MediaGallery
      fragment={fragment}
      services={services}
      media={[displayPhoto('old', true)]}
    />,
  )
  expect(await screen.findByText(/photograph has changed/)).toBeVisible()
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
    expect.objectContaining({ representation: 'display', revision: 'old' }),
    expect.any(AbortSignal),
  )

  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByAltText('Fragment K.1')).toBeVisible()
  expect(screen.getByText('Credit for new')).toBeVisible()
  expect(screen.queryByText('Credit for old')).not.toBeInTheDocument()
  expect(services.binaryLoader.fetch).toHaveBeenLastCalledWith(
    expect.objectContaining({ representation: 'display', revision: 'new' }),
    expect.any(AbortSignal),
  )
})

test('keeps an unverified display available without binding the original revision', async () => {
  const media = [displayPhoto('unverified', false)]
  const services = galleryServices(media)
  render(<MediaGallery fragment={fragment} media={media} services={services} />)
  expect(await screen.findByAltText('Fragment K.1')).toBeVisible()
  expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
    expect.objectContaining({ representation: 'display', revision: undefined }),
    expect.any(AbortSignal),
  )
})

test('loads a nonprimary original-only item without fetching thumbnails', async () => {
  const item = mediaFixture({
    representations: {
      original: {
        url: '/media/original',
        mimeType: 'image/png',
        width: 640,
        height: 480,
      },
      thumbnails: {},
    },
  })
  const services = galleryServices([item])
  render(
    <MediaGallery fragment={fragment} media={[item]} services={services} />,
  )
  expect(await screen.findByAltText('Fragment K.1')).toBeVisible()
  expect(services.binaryLoader.fetch).toHaveBeenCalledTimes(1)
  expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
    { fragmentNumber: 'K.1', mediaId: item.id, representation: 'original' },
    expect.any(AbortSignal),
  )
})

test('paginates thumbnail requests without downloading all originals', async () => {
  const media = Array.from({ length: 14 }, (_, index) =>
    mediaFixture({ id: `image-${index}`, sortOrder: index }),
  )
  const services = galleryServices(media)
  render(<MediaGallery fragment={fragment} media={media} services={services} />)
  await screen.findByAltText('Fragment K.1')
  expect(
    screen.queryByRole('button', { name: 'Photo 13' }),
  ).not.toBeInTheDocument()
  expect(services.binaryLoader.fetch).toHaveBeenCalledTimes(13)
  expect(screen.getByText('Page 1 of 2')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Previous images' })).toBeDisabled()
  await userEvent.click(screen.getByRole('button', { name: 'Next images' }))
  expect(await screen.findByRole('button', { name: 'Photo 13' })).toBeVisible()
  expect(screen.getByText('Page 2 of 2')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Next images' })).toBeDisabled()
  await userEvent.click(screen.getByRole('button', { name: 'Previous images' }))
  expect(await screen.findByRole('button', { name: 'Photo 1' })).toBeVisible()
  expect(screen.getByText('Page 1 of 2')).toBeVisible()
  expect(
    services.binaryLoader.fetch.mock.calls.some(
      ([request]) => request.representation === 'original',
    ),
  ).toBe(false)
})

test('opens on the page that holds the primary image', async () => {
  const media = Array.from({ length: 14 }, (_, index) =>
    mediaFixture({
      id: `image-${index}`,
      sortOrder: index,
      isPrimary: index === 12,
    }),
  )
  const services = galleryServices(media)
  render(<MediaGallery fragment={fragment} media={media} services={services} />)
  await screen.findByAltText('Fragment K.1')
  expect(screen.getByText('Page 2 of 2')).toBeVisible()
  expect(screen.getByRole('button', { name: 'Photo 13' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
    { fragmentNumber: 'K.1', mediaId: 'image-12', representation: 'display' },
    expect.any(AbortSignal),
  )
})

test('downloads a vector copy without rendering or opening it inline', async () => {
  const item = mediaFixture({
    type: 'COPY',
    representations: {
      original: { url: '/media/vector', mimeType: 'image/svg+xml' },
      thumbnails: {},
    },
  })
  const services = galleryServices([item])
  const vector = new Blob(['<svg/>'], { type: 'image/svg+xml' })
  services.binaryLoader.fetch.mockResolvedValue(vector)
  render(
    <MediaGallery fragment={fragment} media={[item]} services={services} />,
  )
  expect(screen.getByText(/No preview available/)).toBeVisible()
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
  await userEvent.click(
    screen.getByRole('button', { name: 'Download original' }),
  )
  await waitFor(() =>
    expect(saveAs).toHaveBeenCalledWith(vector, `eBL-K.1-${item.id}.svg`),
  )
  expect(
    screen.queryByRole('button', { name: 'Open in New Tab' }),
  ).not.toBeInTheDocument()
})

test('renders an empty gallery without starting binary requests', () => {
  const services = galleryServices([])
  render(<MediaGallery fragment={fragment} media={[]} services={services} />)
  expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
})
