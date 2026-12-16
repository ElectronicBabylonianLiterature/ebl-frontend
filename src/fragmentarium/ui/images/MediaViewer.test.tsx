import React from 'react'
import ResizeObserver from 'resize-observer-polyfill'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { saveAs } from 'file-saver'
import MediaViewer from 'fragmentarium/ui/images/MediaViewer'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { Museums } from 'fragmentarium/domain/museum'
import {
  galleryServices,
  imageBlob,
  mediaFixture,
} from 'fragmentarium/ui/images/gallery.testSupport'

const mockGetData = jest.fn()
const mockGetTag = jest.fn()
jest.mock('file-saver', () => ({ saveAs: jest.fn() }))
jest.mock('exif-js', () => ({
  getData: (image: Blob, callback: (this: Blob) => void) =>
    mockGetData(image, callback),
  getTag: () => mockGetTag(),
}))
global.ResizeObserver = ResizeObserver

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:viewer')
})

test('preserves original EXIF credits without requiring museum copyright', async () => {
  mockGetData.mockImplementation(
    (image: Blob, callback: (this: Blob) => void) => callback.call(image),
  )
  mockGetTag.mockReturnValue('Jane Doe')
  const media = mediaFixture({
    representations: {
      original: {
        url: '/original',
        mimeType: 'image/jpeg',
        width: 8000,
        height: 5000,
      },
      thumbnails: {},
    },
  })
  const fragment = fragmentFactory.build(
    {},
    {
      associations: {
        museum: { ...Museums.THE_BRITISH_MUSEUM, copyright: undefined },
      },
    },
  )
  const services = galleryServices([media])
  render(
    <MediaViewer
      fragment={fragment}
      media={media}
      binaryLoader={services.binaryLoader}
    />,
  )
  expect(await screen.findByText('Photograph by Jane Doe')).toBeVisible()
  expect(screen.queryByText(/The Trustees/)).not.toBeInTheDocument()
  expect(services.binaryLoader.fetch).toHaveBeenCalledTimes(1)
})

test.each([
  [
    'over the inline pixel limit',
    { width: 5794, height: 8784 },
    'This original is too large to preview here (50.9 MP).',
  ],
  ['without known dimensions', {}, 'No preview available.'],
] as const)(
  'requires an explicit download for an original %s',
  async (_label, dimensions, message) => {
    const fragment = fragmentFactory.build({ number: 'K.1' })
    const media = mediaFixture({
      representations: {
        original: { url: '/original', mimeType: 'image/jpeg', ...dimensions },
        thumbnails: {},
      },
    })
    const services = galleryServices([media])
    render(
      <MediaViewer
        fragment={fragment}
        media={media}
        binaryLoader={services.binaryLoader}
      />,
    )

    expect(screen.getByText(message)).toBeVisible()
    expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
    expect(saveAs).not.toHaveBeenCalled()
    await userEvent.click(
      screen.getByRole('button', { name: 'Download original' }),
    )
    expect(services.binaryLoader.fetch).toHaveBeenCalledTimes(1)
    expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
      expect.objectContaining({ representation: 'original' }),
      expect.any(AbortSignal),
    )
    await waitFor(() =>
      expect(saveAs).toHaveBeenCalledWith(
        imageBlob,
        `eBL-K.1-${media.id}.jpeg`,
      ),
    )
  },
)

test('reports a pending original download and its failure', async () => {
  let reject: (error: Error) => void = () => undefined
  const loader = {
    fetch: jest
      .fn()
      .mockResolvedValueOnce(imageBlob)
      .mockReturnValueOnce(
        new Promise<Blob>((_resolve, rejectDownload) => {
          reject = rejectDownload
        }),
      ),
  }
  render(
    <MediaViewer
      fragment={fragmentFactory.build()}
      media={mediaFixture()}
      binaryLoader={loader}
    />,
  )
  await screen.findByRole('img')
  await userEvent.click(screen.getByRole('button', { name: 'Download' }))
  expect(screen.getByRole('status')).toHaveTextContent('Downloading original')
  await act(async () => reject(new Error('Download unavailable')))
  expect(await screen.findByText('Download unavailable')).toBeVisible()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})

function renderDisplay(dimensions: { width?: number; height?: number }) {
  const fragment = fragmentFactory.build({ number: 'BM.58386' })
  const media = mediaFixture({
    attribution: 'Photographer',
    representations: {
      original: { url: '/file', mimeType: 'image/jpeg', ...dimensions },
      display: {
        url: '/display',
        mimeType: 'image/jpeg',
        width: 1332,
        height: 2560,
      },
      thumbnails: {},
    },
  })
  const { binaryLoader } = galleryServices([media])
  const view = render(
    <MediaViewer
      fragment={fragment}
      media={media}
      binaryLoader={binaryLoader}
    />,
  )
  return { ...view, fetch: binaryLoader.fetch, media }
}

test('zooms from the display to the original once and reuses it for download and new tabs', async () => {
  const full = new Blob(['original'], { type: 'image/jpeg' })
  const open = jest.spyOn(window, 'open').mockReturnValue(null)
  jest
    .spyOn(URL, 'createObjectURL')
    .mockImplementation((blob) =>
      blob === full ? 'blob:full' : 'blob:preview',
    )
  const { fetch, media } = renderDisplay({ width: 4229, height: 8128 })
  const image = await screen.findByRole('img')
  await waitFor(() => expect(image).toHaveAttribute('src', 'blob:preview'))
  expect(screen.getByText('Preview · 1332 × 2560 px')).toBeVisible()
  expect(fetch).toHaveBeenCalledTimes(1)
  fetch.mockResolvedValueOnce(full)
  await userEvent.click(screen.getByRole('button', { name: 'Zoom In' }))
  expect(
    await screen.findByText('Full resolution · 4229 × 8128 px'),
  ).toBeVisible()
  expect(screen.getByRole('img')).toBe(image)
  await waitFor(() => expect(image).toHaveAttribute('src', 'blob:full'))
  expect(fetch).toHaveBeenLastCalledWith(
    {
      fragmentNumber: 'BM.58386',
      mediaId: media.id,
      representation: 'original',
    },
    expect.any(AbortSignal),
  )
  await userEvent.click(screen.getByRole('button', { name: 'Zoom In' }))
  await userEvent.click(
    screen.getByRole('button', { name: 'Open full resolution in new tab' }),
  )
  expect(open).toHaveBeenCalledWith('blob:full', '_blank')
  open.mockRestore()
  await userEvent.click(screen.getByRole('button', { name: 'Download' }))
  expect(saveAs).toHaveBeenCalledWith(full, `eBL-BM.58386-${media.id}.jpeg`)
  expect(fetch).toHaveBeenCalledTimes(2)
})

test('keeps the preview on unsafe original responses and allows explicit retry', async () => {
  const { fetch } = renderDisplay({ width: 8000, height: 5000 })
  const initial = await screen.findByRole('img')
  fetch.mockResolvedValueOnce(new Blob(['<svg/>'], { type: 'image/svg+xml' }))
  await userEvent.click(
    screen.getByRole('button', { name: 'View full resolution' }),
  )
  expect(
    await screen.findByText(/Could not load full resolution/),
  ).toBeVisible()
  expect(screen.getByRole('img')).toBe(initial)
  await userEvent.click(
    screen.getByRole('button', { name: 'Retry full resolution' }),
  )
  expect(
    await screen.findByText('Full resolution · 8000 × 5000 px'),
  ).toBeVisible()
  expect(fetch).toHaveBeenCalledTimes(3)
})

test('restores the preview when the browser cannot decode the original', async () => {
  const { fetch } = renderDisplay({ width: 4229, height: 8128 })
  const image = await screen.findByRole('img')
  await userEvent.click(
    screen.getByRole('button', { name: 'View full resolution' }),
  )
  await screen.findByText('Full resolution · 4229 × 8128 px')
  fireEvent.error(image)
  expect(
    await screen.findByText(/Preview.*Could not load full resolution/),
  ).toBeVisible()
  expect(screen.getByRole('img')).toBe(image)
  await userEvent.click(screen.getByRole('button', { name: 'Zoom In' }))
  expect(
    screen.getByRole('button', { name: 'Retry full resolution' }),
  ).toBeVisible()
  expect(fetch).toHaveBeenCalledTimes(2)
})

test('aborts pending detail when the photo is closed', async () => {
  const { fetch, unmount } = renderDisplay({ width: 4229, height: 8128 })
  await screen.findByRole('img')
  fetch.mockReturnValueOnce(new Promise<Blob>(() => undefined))
  await userEvent.click(
    screen.getByRole('button', { name: 'View full resolution' }),
  )
  expect(screen.getByText(/Loading full resolution/)).toBeVisible()
  expect(screen.getByRole('img')).toBeVisible()
  const signal = fetch.mock.calls[1][1] as AbortSignal
  unmount()
  expect(signal.aborted).toBe(true)
})

test.each([{ width: 6513, height: 17568 }, {}])(
  'keeps the display and requires a download when inline detail is unsafe (%p)',
  async (dimensions) => {
    const { fetch } = renderDisplay(dimensions)
    await screen.findByRole('img')
    expect(screen.queryByText('View full resolution')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Open preview in new tab' }),
    ).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Zoom In' }))
    expect(fetch).toHaveBeenCalledTimes(1)
    await userEvent.click(
      screen.getByRole('button', { name: 'Download original' }),
    )
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(saveAs).toHaveBeenCalled()
  },
)

test.each(['Download', 'View full resolution'])(
  'shares a pending original when %s starts first',
  async (first) => {
    const { fetch } = renderDisplay({ width: 4229, height: 8128 })
    await screen.findByRole('img')
    let resolve!: (value: Blob) => void
    fetch.mockReturnValueOnce(
      new Promise<Blob>((done) => {
        resolve = done
      }),
    )
    await userEvent.click(screen.getByRole('button', { name: first }))
    await userEvent.click(
      screen.getByRole('button', {
        name: first === 'Download' ? 'View full resolution' : 'Download',
      }),
    )
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(saveAs).not.toHaveBeenCalled()
    await act(async () => resolve(imageBlob))
    expect(await screen.findByText(/Full resolution · 4229/)).toBeVisible()
    expect(saveAs).toHaveBeenCalledTimes(1)
  },
)
