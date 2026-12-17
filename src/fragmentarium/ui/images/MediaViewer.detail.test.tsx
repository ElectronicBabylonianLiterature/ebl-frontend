import React from 'react'
import ResizeObserver from 'resize-observer-polyfill'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { saveAs } from 'file-saver'
import MediaViewer from 'fragmentarium/ui/images/MediaViewer'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { ApiError } from 'http/ApiClient'
import {
  galleryServices,
  imageBlob,
  mediaFixture,
} from 'fragmentarium/ui/images/gallery.testSupport'

jest.mock('file-saver', () => ({ saveAs: jest.fn() }))
global.ResizeObserver = ResizeObserver

beforeEach(() => {
  jest.clearAllMocks()
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:viewer')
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

test.each(['success', 'failure'])(
  'aborts pending detail when the photo is closed and ignores a late %s',
  async (outcome) => {
    const { fetch, unmount } = renderDisplay({ width: 4229, height: 8128 })
    let finish!: () => void
    const pending = new Promise<Blob>((resolve, reject) => {
      finish = () =>
        outcome === 'success' ? resolve(imageBlob) : reject(new Error('Closed'))
    })
    fetch.mockReturnValueOnce(pending)
    await userEvent.click(
      await screen.findByRole('button', { name: 'View full resolution' }),
    )
    expect(screen.getByText(/Loading full resolution/)).toBeVisible()
    expect(screen.getByRole('img')).toBeVisible()
    const signal = fetch.mock.calls[1][1] as AbortSignal
    unmount()
    expect(signal.aborted).toBe(true)
    await act(async () => finish())
    expect(saveAs).not.toHaveBeenCalled()
  },
)

test('clears a smaller photo when zoom access has expired', async () => {
  const { fetch } = renderDisplay({ width: 4229, height: 8128 })
  fetch.mockRejectedValueOnce(new ApiError('Zoom denied', {}, 403))
  await userEvent.click(
    await screen.findByRole('button', { name: 'View full resolution' }),
  )
  expect(await screen.findByText('Zoom denied')).toBeVisible()
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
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
