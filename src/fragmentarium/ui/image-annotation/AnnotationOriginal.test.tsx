import { act, fireEvent, screen } from '@testing-library/react'
import {
  galleryServices,
  imageBlob,
} from 'fragmentarium/ui/images/gallery.testSupport'
import { ApiError } from 'http/ApiClient'
import {
  fragmentService,
  renderPreview,
} from 'fragmentarium/ui/image-annotation/AnnotationPreview.testSupport'
import {
  photo,
  imageSize,
  loadEditablePreview,
} from 'fragmentarium/ui/image-annotation/annotation.testSupport'

it('loads native detail once on zoom while keeping the same upright drawing surface', async () => {
  const media = galleryServices([
    {
      ...photo,
      representations: {
        ...photo.representations,
        original: {
          ...photo.representations.original,
          width: 4000,
          height: 6000,
        },
      },
    },
  ])
  renderPreview(media)
  const preview = await loadEditablePreview()
  const target = screen.getByTestId('annotation__target')
  expect(media.binaryLoader.fetch).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByText('Zoom In +'))
  const detail = await screen.findByAltText('')
  expect(media.binaryLoader.fetch).toHaveBeenLastCalledWith(
    {
      fragmentNumber: 'K.1',
      mediaId: 'photo',
      revision: 'one',
      representation: 'original',
    },
    expect.any(AbortSignal),
  )
  expect(screen.getByText('Save')).toBeDisabled()
  expect(detail).not.toBeVisible()
  imageSize(detail, 6000, 4000)
  fireEvent.load(detail)
  expect(detail).toBeVisible()
  expect(screen.getByText('Full resolution: 6000 × 4000 pixels.')).toBeVisible()
  expect(screen.getByText('Save')).toBeEnabled()
  expect(screen.getByRole('img')).toBe(preview)
  expect(screen.getByTestId('annotation__target')).toBe(target)
  fireEvent.click(screen.getByText('1:1'))
  expect(media.binaryLoader.fetch).toHaveBeenCalledTimes(2)
})

it('rejects invalid original responses and stale revisions without replacing the preview', async () => {
  const media = galleryServices([photo])
  renderPreview(media)
  const preview = await loadEditablePreview()
  media.binaryLoader.fetch
    .mockResolvedValueOnce(new Blob(['bad'], { type: 'image/png' }))
    .mockResolvedValueOnce(new Blob([], { type: 'image/jpeg' }))
    .mockResolvedValueOnce(imageBlob)
    .mockResolvedValueOnce(imageBlob)
    .mockResolvedValueOnce(imageBlob)
    .mockRejectedValueOnce(new Error('Offline'))
    .mockRejectedValueOnce(new ApiError('Changed', {}, 409))
  const retry = async (): Promise<void> => {
    const button = await screen.findByText('Retry detail')
    expect(screen.getByRole('img')).toBe(preview)
    expect(screen.getByText('Save')).toBeDisabled()
    await act(async () => {
      button.click()
    })
  }
  fireEvent.click(screen.getByText('1:1'))
  await retry()
  await retry()
  fireEvent.error(await screen.findByAltText(''))
  await retry()
  for (const [width, height] of [
    [800, 1200],
    [1200, 799],
  ]) {
    const image = await screen.findByAltText('')
    imageSize(image, width, height)
    fireEvent.load(image)
    await retry()
  }
  await retry()
  expect(await screen.findByRole('alert')).toHaveTextContent('Changed')
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(fragmentService.findAnnotations).toHaveBeenCalledTimes(1)
})

it.each(['resolve', 'reject'])(
  'aborts detail and ignores a late %s after closing',
  async (outcome) => {
    const media = galleryServices([photo])
    const { unmount } = renderPreview(media)
    await loadEditablePreview()
    let finish!: () => void
    media.binaryLoader.fetch.mockReturnValueOnce(
      new Promise<Blob>((resolve, reject) => {
        finish = () =>
          outcome === 'resolve'
            ? resolve(imageBlob)
            : reject(new ApiError('Removed', {}, 404))
      }),
    )
    fireEvent.click(screen.getByText('1:1'))
    const signal = media.binaryLoader.fetch.mock.calls[1][1] as AbortSignal
    unmount()
    expect(signal.aborted).toBe(true)
    await act(async () => finish())
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1)
  },
)

it.each([
  [6001, 6000],
  [6000, 6001],
])(
  'accepts verified %i × %i axes after square preview rounding',
  async (width, height) => {
    const media = galleryServices([
      {
        ...photo,
        representations: {
          ...photo.representations,
          display: {
            ...photo.representations.display!,
            width: 2560,
            height: 2560,
          },
          original: {
            ...photo.representations.original,
            width: 6001,
            height: 6000,
          },
        },
      },
    ])
    renderPreview(media)
    const preview = await screen.findByRole('img', { name: 'K.1' })
    imageSize(preview, 2560, 2560)
    fireEvent.load(preview)
    fireEvent.click(await screen.findByText('Zoom In +'))
    const detail = await screen.findByAltText('')
    imageSize(detail, width, height)
    fireEvent.load(detail)
    expect(
      screen.getByText(`Full resolution: ${width} × ${height} pixels.`),
    ).toBeVisible()
    expect(screen.getByText('Save')).toBeEnabled()
  },
)
