import React from 'react'
import ResizeObserver from 'resize-observer-polyfill'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { saveAs } from 'file-saver'
import { ApiError } from 'http/ApiClient'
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
        revision: 'source-version',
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
  expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
    expect.objectContaining({
      representation: 'original',
      revision: 'source-version',
    }),
    expect.any(AbortSignal),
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

test('a temporarily unavailable display still lets researchers download the original or retry', async () => {
  const media = mediaFixture()
  const { binaryLoader } = galleryServices([media])
  binaryLoader.fetch.mockRejectedValueOnce(
    new ApiError('Display unavailable', {}, 503),
  )
  render(
    <MediaViewer
      fragment={fragmentFactory.build()}
      media={media}
      binaryLoader={binaryLoader}
    />,
  )
  await userEvent.click(
    await screen.findByRole('button', { name: 'Download original' }),
  )
  expect(binaryLoader.fetch).toHaveBeenLastCalledWith(
    expect.objectContaining({ representation: 'original' }),
    expect.any(AbortSignal),
  )
  expect(saveAs).toHaveBeenCalledTimes(1)
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByRole('img')).toBeVisible()
})

test.each([401, 403, 404])(
  'no download fallback after status %i',
  async (status) => {
    const { binaryLoader } = galleryServices()
    binaryLoader.fetch.mockRejectedValueOnce(
      new ApiError('Access denied', {}, status),
    )
    render(
      <MediaViewer
        fragment={fragmentFactory.build()}
        media={mediaFixture()}
        binaryLoader={binaryLoader}
      />,
    )
    expect(await screen.findByText('Access denied')).toBeVisible()
    expect(
      screen.queryByRole('button', { name: /download/i }),
    ).not.toBeInTheDocument()
  },
)

test('requires a new authorized request after a denied download', async () => {
  const { binaryLoader } = galleryServices()
  binaryLoader.fetch
    .mockResolvedValueOnce(imageBlob)
    .mockRejectedValueOnce(new ApiError('Authorization expired', {}, 401))
  render(
    <MediaViewer
      fragment={fragmentFactory.build()}
      media={mediaFixture()}
      binaryLoader={binaryLoader}
    />,
  )
  await userEvent.click(await screen.findByRole('button', { name: 'Download' }))
  expect(await screen.findByText('Authorization expired')).toBeVisible()
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(saveAs).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(saveAs).toHaveBeenCalledTimes(1)
})

test.each([new Error('Offline'), new ApiError('Offline', {})])(
  'offers an original after a preview network error (%p)',
  async (error) => {
    const { binaryLoader } = galleryServices()
    binaryLoader.fetch.mockRejectedValueOnce(error)
    render(
      <MediaViewer
        fragment={fragmentFactory.build()}
        media={mediaFixture()}
        binaryLoader={binaryLoader}
      />,
    )
    expect(
      await screen.findByRole('button', { name: 'Download original' }),
    ).toBeVisible()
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
