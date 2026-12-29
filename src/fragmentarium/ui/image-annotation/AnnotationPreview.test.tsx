import { fireEvent, screen, waitFor } from '@testing-library/react'
import {
  galleryServices,
  imageBlob,
} from 'fragmentarium/ui/images/gallery.testSupport'
import { ApiError } from 'http/ApiClient'
import {
  fragmentService,
  initial,
  renderPreview,
} from 'fragmentarium/ui/image-annotation/AnnotationPreview.testSupport'
import {
  largePhoto,
  photo,
  imageSize,
  loadEditablePreview,
} from 'fragmentarium/ui/image-annotation/annotation.testSupport'

let media: ReturnType<typeof galleryServices>
beforeEach(() => {
  media = galleryServices([largePhoto])
})

it('rejects invalid images and retries only the pinned display', async () => {
  media.binaryLoader.fetch.mockResolvedValueOnce(new Blob())
  renderPreview(media)
  fireEvent.click(await screen.findByText('Retry preview'))
  const image = await screen.findByRole('img', { name: 'K.1' })
  imageSize(image, 400, 600)
  fireEvent.load(image)
  expect(screen.queryByText('Save')).not.toBeInTheDocument()
  fireEvent.click(await screen.findByText('Retry preview'))
  fireEvent.error(await screen.findByRole('img', { name: 'K.1' }))
  fireEvent.click(await screen.findByText('Retry preview'))
  await loadEditablePreview()
  expect(fragmentService.findAnnotations).toHaveBeenCalledTimes(1)
  const { calls } = media.binaryLoader.fetch.mock
  expect(calls.map(([r]) => r.representation)).toEqual(Array(4).fill('display'))
})

it('keeps the preview on failed detail and invalidates on a concealed access error', async () => {
  jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      return {
        left: 0,
        top: 0,
        ...(this.classList.contains('MediaTileLayer')
          ? { width: 12000, height: 8000 }
          : { width: 512, height: 512 }),
      } as DOMRect
    })
  media.binaryLoader.fetch
    .mockResolvedValueOnce(imageBlob)
    .mockResolvedValueOnce(new Blob(['tile'], { type: 'image/png' }))
    .mockRejectedValueOnce(new ApiError('Removed', {}, 404))
  renderPreview(media)
  const image = await loadEditablePreview()
  const tile = await screen.findByAltText('')
  expect(media.binaryLoader.fetch).toHaveBeenLastCalledWith(
    expect.objectContaining({
      representation: { x: 0, y: 0, divisor: 1 },
      revision: 'one',
    }),
    expect.any(AbortSignal),
  )
  imageSize(tile, 512, 511)
  fireEvent.load(tile)
  expect(screen.getByRole('img')).toBe(image)
  expect(screen.getByText('Save')).toBeDisabled()
  fireEvent.click(screen.getByText('Retry detail'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Removed')
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(screen.queryByText('Save')).not.toBeInTheDocument()
})

function pointer(
  target: HTMLElement,
  type: string,
  x: number,
  y: number,
  shiftKey = false,
) {
  const event = new MouseEvent(type, {
    bubbles: true,
    clientX: x,
    clientY: y,
    shiftKey,
  })
  Object.defineProperties(event, {
    pointerType: { value: 'touch' },
    pointerId: { value: 1 },
    pageX: { value: x + 200 },
    pageY: { value: y + 500 },
  })
  fireEvent(target, event)
}

it('draws in the transformed viewport frame and never draws during pan', async () => {
  renderPreview(galleryServices([photo]))
  await loadEditablePreview()
  const target = screen.getByTestId('annotation__target')
  jest.spyOn(target, 'getBoundingClientRect').mockReturnValue({
    left: -50,
    top: -200,
    width: 1000,
    height: 800,
  } as DOMRect)
  const pan = jest.fn()
  document.addEventListener('touchstart', pan)
  const touch = () =>
    fireEvent.touchStart(target, { touches: [{ clientX: 10, clientY: 20 }] })
  touch()
  expect(pan).not.toHaveBeenCalled()
  fireEvent.touchStart(target, {
    touches: [
      { clientX: 10, clientY: 20 },
      { clientX: 40, clientY: 80 },
    ],
  })
  fireEvent.touchEnd(target)
  expect(pan).toHaveBeenCalledTimes(1)
  pan.mockClear()
  const drag = (x: number, y: number, shift = false) => {
    pointer(target, 'pointerdown', 50, 40, shift)
    pointer(target, 'pointermove', x, y, shift)
    pointer(target, 'pointerup', x, y, shift)
  }
  drag(100, 50, true)
  fireEvent.click(screen.getByText('Pan'))
  touch()
  document.removeEventListener('touchstart', pan)
  expect(pan).toHaveBeenCalledTimes(1)
  fireEvent.touchEnd(target)
  drag(200, 100)
  expect(screen.queryByText(/Unsaved/)).not.toBeInTheDocument()
  fireEvent.click(screen.getByText('Pan'))
  drag(51, 41)
  expect(screen.getByText(/larger box/)).toBeVisible()
  expect(screen.getByText('blank')).toBeDisabled()
  drag(250, 200)
  expect(screen.getByText(/Select a reading/)).toBeVisible()
  const blank = screen.getByText('blank')
  fireEvent.mouseEnter(blank)
  expect(screen.getByText('No sign')).toBeVisible()
  fireEvent.mouseLeave(blank)
  fireEvent.click(blank)
  expect(screen.getByTestId('annotation__box')).toHaveStyle({
    left: '10%',
    top: '30%',
    width: '20%',
    height: '20%',
  })
  fireEvent.click(screen.getByText('Automatic Selection'))
  drag(2500, 1000)
  expect(screen.getAllByTestId('annotation__box')).toHaveLength(2)
  fragmentService.updateAnnotations.mockResolvedValueOnce({
    ...initial,
    annotationRevision: 1,
  })
  fireEvent.click(screen.getByText('Save'))
  await waitFor(() =>
    expect(fragmentService.updateAnnotations).toHaveBeenCalledWith({
      ...initial,
      annotations: [
        expect.objectContaining({
          geometry: { x: 10, y: 30, width: 20, height: 20, type: 'RECTANGLE' },
        }),
        expect.objectContaining({
          geometry: { x: 10, y: 30, width: 90, height: 70, type: 'RECTANGLE' },
        }),
      ],
    }),
  )
})

it('inverts label and card scaling on zoom', async () => {
  renderPreview(media)
  await loadEditablePreview()
  const surface = screen.getByRole('group', {
    name: 'Photograph and sign boxes',
  })
  fireEvent.click(screen.getByText('Zoom In +'))
  await waitFor(() =>
    expect(
      Number(surface.style.getPropertyValue('--annotation-scale')),
    ).toBeGreaterThan(0),
  )
  expect(
    Number(surface.style.getPropertyValue('--annotation-scale')),
  ).toBeLessThan(1)
})

it('locks after a previously loaded preview becomes unreadable', async () => {
  renderPreview(media)
  const image = await loadEditablePreview()
  fireEvent.error(image)
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Preview no longer available',
  )
  expect(screen.queryByText('Save')).not.toBeInTheDocument()
})

it('retains the preview but blocks editing above the visible tile limit', async () => {
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    left: 0,
    top: 0,
    width: 12000,
    height: 8000,
  } as DOMRect)
  renderPreview(media)
  const image = await loadEditablePreview()
  expect(await screen.findByText(/Zoom in further/)).toBeVisible()
  expect(screen.getByText('Save')).toBeDisabled()
  expect(screen.getByRole('img')).toBe(image)
  expect(media.binaryLoader.fetch).toHaveBeenCalledTimes(1)
})

it('waits for every visible native tile before letting researchers edit', async () => {
  jest
    .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
    .mockImplementation(function (this: HTMLElement) {
      return {
        left: 0,
        top: 0,
        ...(this.classList.contains('MediaTileLayer')
          ? { width: 12000, height: 8000 }
          : { width: 1024, height: 512 }),
      } as DOMRect
    })
  media.binaryLoader.fetch
    .mockResolvedValueOnce(imageBlob)
    .mockResolvedValue(new Blob(['tile'], { type: 'image/png' }))
  renderPreview(media)
  await loadEditablePreview()
  expect(await screen.findByText(/Loading full resolution/)).toBeVisible()
  expect(screen.getByText('Save')).toBeDisabled()
  await waitFor(() => expect(screen.getAllByAltText('')).toHaveLength(2))
  const [first, second] = screen.getAllByAltText('')
  imageSize(first, 512, 512)
  imageSize(second, 512, 512)
  fireEvent.load(first)
  expect(screen.getByText('Save')).toBeDisabled()
  fireEvent.load(second)
  expect(screen.getByText('Save')).toBeEnabled()
  expect(screen.queryByText(/Loading full resolution/)).not.toBeInTheDocument()
})
