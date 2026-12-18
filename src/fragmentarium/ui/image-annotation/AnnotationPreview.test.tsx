import React from 'react'
import AnnotationSession from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSession.testSupport'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import ResizeObserver from 'resize-observer-polyfill'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import FragmentService from 'fragmentarium/application/FragmentService'
import SignService from 'signs/application/SignService'
import {
  galleryServices,
  imageBlob,
} from 'fragmentarium/ui/images/gallery.testSupport'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { ApiError } from 'http/ApiClient'
import Annotator from 'fragmentarium/ui/image-annotation/Annotator'
import {
  largePhoto,
  imageSize,
  loadEditablePreview,
} from 'fragmentarium/ui/image-annotation/annotation.testSupport'
global.ResizeObserver = ResizeObserver
jest.mock('fragmentarium/application/FragmentService')
jest.mock('signs/application/SignService')
const fragmentService = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()
const signService = new (SignService as jest.Mock<jest.Mocked<SignService>>)()
const initial = {
  fragmentNumber: 'K.1',
  mediaId: 'photo',
  revision: 'one',
  textRevision: 'a'.repeat(64),
  annotationRevision: 0,
  annotations: [],
}
let media: ReturnType<typeof galleryServices>
beforeEach(() => {
  media = galleryServices([largePhoto])
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview')
  fragmentService.reloadFragment.mockResolvedValue(
    fragmentFactory.build({
      number: 'K.1',
      textRevision: initial.textRevision,
    }),
  )
  fragmentService.findAnnotations.mockResolvedValue(initial)
  signService.associateSigns.mockResolvedValue([])
})
afterEach(() => jest.restoreAllMocks())

function setup() {
  render(
    <MediaGalleryContext.Provider value={media}>
      <Annotator
        number="K.1"
        fragmentService={fragmentService}
        signService={signService}
      />
    </MediaGalleryContext.Provider>,
    { wrapper: AnnotationSession },
  )
}

it('rejects invalid images and retries only the pinned display', async () => {
  media.binaryLoader.fetch.mockResolvedValueOnce(new Blob())
  setup()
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
  setup()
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
  setup()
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
  setup()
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
  setup()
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
  setup()
  const image = await loadEditablePreview()
  expect(await screen.findByText(/Zoom in further/)).toBeVisible()
  expect(screen.getByText('Save')).toBeDisabled()
  expect(screen.getByRole('img')).toBe(image)
  expect(media.binaryLoader.fetch).toHaveBeenCalledTimes(1)
})
