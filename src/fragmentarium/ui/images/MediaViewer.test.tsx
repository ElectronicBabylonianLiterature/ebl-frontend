import React from 'react'
import ResizeObserver from 'resize-observer-polyfill'
import { act, render, screen, waitFor } from '@testing-library/react'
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
