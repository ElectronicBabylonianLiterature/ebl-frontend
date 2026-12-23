import React from 'react'
import ResizeObserver from 'resize-observer-polyfill'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { saveAs } from 'file-saver'
import { ApiError } from 'http/ApiClient'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import type { MediaBinaryRequest } from 'fragmentarium/application/MediaBinaryLoader'
import type { MediaResource } from 'fragmentarium/domain/media'
import MediaGallery from 'fragmentarium/ui/images/MediaGallery'
import {
  galleryServices,
  mediaFixture,
  imageBlob,
} from 'fragmentarium/ui/images/gallery.testSupport'

jest.mock('file-saver', () => ({ saveAs: jest.fn() }))
global.ResizeObserver = ResizeObserver
const fragment = fragmentFactory.build({ number: 'K.1' })
const height = (3907 * 5120) / 1954

function photo(revision: string, id = 'second'): MediaResource {
  return mediaFixture({
    id,
    caption: id,
    representations: {
      original: {
        url: '/file',
        mimeType: 'image/jpeg',
        width: 10241,
        height: 3907,
      },
      display: {
        url: '/display',
        mimeType: 'image/jpeg',
        width: 1954,
        height: 5120,
      },
      tiles: {
        width: 3907,
        height: 10241,
        maxDivisor: 2,
        tileSize: 512,
        revision,
      },
      thumbnails: {},
    },
  })
}

beforeEach(() => {
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:revision')
  jest.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined)
  jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      return (
        this.classList.contains('MediaTileLayer')
          ? { width: 3907, height, left: 0, top: 0 }
          : { width: 500, height: 500, left: 0, top: 0 }
      ) as DOMRect
    })
})

afterEach(() => jest.restoreAllMocks())

test('refreshing a removed photo clears stale pixels without fetching the original', async () => {
  const services = galleryServices([])
  services.binaryLoader.fetch.mockRejectedValueOnce(
    new ApiError('Removed', {}, 404),
  )
  render(
    <MediaGallery
      fragment={fragment}
      services={services}
      media={[photo('old')]}
    />,
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Retry' }))
  expect(await screen.findByText('No images available.')).toBeVisible()
  expect(services.binaryLoader.fetch).toHaveBeenCalledTimes(1)
})

test('keeps a pending tile on a same-revision gallery rerender', async () => {
  const props = { fragment, services: galleryServices() }
  const fetchBinary = props.services.binaryLoader.fetch
  let finish!: (blob: Blob) => void
  const pending = new Promise<Blob>((resolve) => {
    finish = resolve
  })
  fetchBinary.mockResolvedValueOnce(imageBlob).mockReturnValueOnce(pending)
  const gallery = (): JSX.Element => (
    <MediaGallery {...props} media={[photo('same')]} />
  )
  const { rerender } = render(gallery())
  await waitFor(() => expect(fetchBinary).toHaveBeenCalledTimes(2))
  const [request, signal] = fetchBinary.mock.calls[1]
  expect(request.representation).toEqual({ divisor: 1, x: 0, y: 0 })
  rerender(gallery())
  expect(signal.aborted).toBe(false)
  finish(imageBlob)
  expect(await screen.findByAltText('')).toBeInTheDocument()
  expect(fetchBinary).toHaveBeenCalledTimes(2)
})

test.each(['success', 'failure'])(
  'ignores late tile %s from a superseded revision',
  async (outcome) => {
    const services = galleryServices()
    let settle!: () => void
    const lateTile = new Promise<Blob>((resolve, reject) => {
      settle = () =>
        outcome === 'success'
          ? resolve(imageBlob)
          : reject(new ApiError('Replaced', {}, 409))
    })
    services.binaryLoader.fetch
      .mockResolvedValueOnce(imageBlob)
      .mockReturnValueOnce(lateTile)
    const gallery = (revision: string): JSX.Element => (
      <MediaGallery
        fragment={fragment}
        services={services}
        media={[photo(revision)]}
      />
    )
    const { rerender } = render(gallery('one'))
    await waitFor(() =>
      expect(services.binaryLoader.fetch).toHaveBeenCalledTimes(2),
    )
    rerender(gallery('two'))
    settle()
    const tile = await screen.findByAltText('')
    expect(tile).not.toBeVisible()
    Object.defineProperties(tile, {
      naturalWidth: { value: 512 },
      naturalHeight: { value: 512 },
    })
    fireEvent.load(tile)
    expect(tile).toBeVisible()
    expect(screen.queryByText(/photograph has changed/)).not.toBeInTheDocument()
  },
)

test.each(['display', 'tile', 'original'])(
  'recovers the selected photo on a stale %s request',
  async (failure) => {
    const first = photo('stable', 'first')
    const services = galleryServices([first, photo('old')])
    const conflict = new ApiError('Replaced', {}, 409)
    services.binaryLoader.fetch.mockImplementation(
      async ({ representation, revision }: MediaBinaryRequest) => {
        const operation =
          typeof representation === 'object' ? 'tile' : representation
        if (revision === 'old' && operation === failure) throw conflict
        return imageBlob
      },
    )
    render(
      <MediaGallery
        fragment={fragment}
        services={services}
        media={[first, photo('old')]}
      />,
    )
    await userEvent.click(await screen.findByRole('button', { name: 'second' }))
    if (failure === 'original') {
      await screen.findByAltText('second')
      await userEvent.click(
        screen.getByRole('button', { name: 'Download original' }),
      )
    }
    expect(await screen.findByText(/photograph has changed/)).toBeVisible()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /download/i }),
    ).not.toBeInTheDocument()
    expect(saveAs).not.toHaveBeenCalled()
    services.repository.findByFragment.mockResolvedValue([first, photo('new')])
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(await screen.findByAltText('second')).toBeVisible()
    expect(services.repository.findByFragment).toHaveBeenCalledTimes(1)
    expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
      expect.objectContaining({
        representation: 'display',
        revision: 'new',
        mediaId: 'second',
      }),
      expect.any(AbortSignal),
    )
  },
)

test('discards all blobs on replacement and aligns the native layer to both preview axes', async () => {
  const services = galleryServices()
  const gallery = (revision: string): JSX.Element => (
    <MediaGallery
      fragment={fragment}
      services={services}
      media={[photo(revision)]}
    />
  )
  const { rerender } = render(gallery('one'))
  const tile = await screen.findByAltText('')
  expect(screen.getByTestId('native-tile-surface')).toHaveStyle({
    transform: `scale(1, ${height / 10241})`,
  })
  const signal = services.binaryLoader.fetch.mock.calls[1][1] as AbortSignal
  rerender(gallery('two'))
  expect(signal.aborted).toBe(true)
  expect(tile).not.toBeInTheDocument()
  expect(URL.revokeObjectURL).toHaveBeenCalledTimes(2)
  await waitFor(() =>
    expect(services.binaryLoader.fetch).toHaveBeenLastCalledWith(
      expect.objectContaining({
        revision: 'two',
        representation: { divisor: 1, x: 0, y: 0 },
      }),
      expect.any(AbortSignal),
    ),
  )
})

test.each([true, false])(
  'checks access once for a missing tile (still listed=%s)',
  async (retained) => {
    const item = photo('same')
    const services = galleryServices(retained ? [item] : [])
    services.binaryLoader.fetch.mockImplementation(
      async ({ representation }: MediaBinaryRequest) => {
        if (typeof representation === 'object')
          throw new ApiError('Missing tile', {}, 404)
        return imageBlob
      },
    )
    render(
      <MediaGallery fragment={fragment} services={services} media={[item]} />,
    )
    if (retained) {
      expect(
        await screen.findByRole('button', { name: 'Retry detail' }),
      ).toBeVisible()
      expect(screen.getByAltText('second')).toBeVisible()
    } else {
      expect(await screen.findByText('No images available.')).toBeVisible()
      expect(screen.queryByAltText('second')).not.toBeInTheDocument()
    }
    expect(services.repository.findByFragment).toHaveBeenCalledTimes(1)
  },
)
