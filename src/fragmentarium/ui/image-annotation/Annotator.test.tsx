import React from 'react'
import AnnotationSession from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSession.testSupport'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { saveAs } from 'file-saver'
import ResizeObserver from 'resize-observer-polyfill'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import FragmentService from 'fragmentarium/application/FragmentService'
import SignService from 'signs/application/SignService'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import {
  galleryServices,
  mediaFixture,
} from 'fragmentarium/ui/images/gallery.testSupport'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { annotations as boxes } from 'test-support/test-annotation'
import Annotation from 'fragmentarium/domain/annotation'
import { ApiError } from 'http/ApiClient'
import Annotator from 'fragmentarium/ui/image-annotation/Annotator'
import {
  photo,
  loadPreview,
} from 'fragmentarium/ui/image-annotation/annotation.testSupport'

jest.mock('file-saver', () => ({ saveAs: jest.fn() }))
jest.mock('fragmentarium/application/FragmentService')
jest.mock('signs/application/SignService')
global.ResizeObserver = ResizeObserver
const fragmentService = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()
const signService = new (SignService as jest.Mock<jest.Mocked<SignService>>)()
const annotations = boxes.map(
  (box) => new Annotation({ ...box.geometry, width: 2 }, box.data),
)
const binding = { fragmentNumber: 'K.1', mediaId: 'photo', revision: 'one' }
const initial = {
  ...binding,
  textRevision: 'a'.repeat(64),
  annotationRevision: 2,
  annotations: [],
}
const second = { ...photo, id: 'second', caption: 'Back', isPrimary: true }
const editor = (
  <Annotator
    number="K.1"
    fragmentService={fragmentService}
    signService={signService}
  />
)
let media: ReturnType<typeof galleryServices>
function view() {
  return (
    <MediaGalleryContext.Provider value={media}>
      <AnnotationSession>{editor}</AnnotationSession>
    </MediaGalleryContext.Provider>
  )
}
beforeEach(() => {
  media = galleryServices([photo])
  jest.spyOn(URL, 'createObjectURL').mockReturnValue('blob:preview')
  fragmentService.reloadFragment.mockResolvedValue(
    fragmentFactory.build({
      number: 'K.1',
      textRevision: initial.textRevision,
    }),
  )
  fragmentService.findAnnotations.mockImplementation(async (requested) => ({
    ...initial,
    ...requested,
  }))
  signService.associateSigns.mockResolvedValue([])
  fragmentService.generateAnnotations.mockResolvedValue({
    ...initial,
    annotations,
  })
})
afterEach(() => jest.restoreAllMocks())

it('does not request a legacy photo when media is unavailable', () => {
  render(editor)
  expect(screen.getByRole('alert')).toHaveTextContent('Media access')
  expect(fragmentService.findPhoto).not.toHaveBeenCalled()
})

it('requires a PHOTO with a verified source, retried explicitly', async () => {
  media.repository.findByFragment
    .mockResolvedValueOnce([{ ...photo, type: 'COPY' }])
    .mockResolvedValueOnce([mediaFixture({ id: 'photo' })])
  render(view())
  fireEvent.click(await screen.findByText('Retry photographs'))
  expect(await screen.findByText(/reprocess/)).toBeVisible()
  expect(media.binaryLoader.fetch).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('Retry photographs'))
  await loadPreview()
  expect(await screen.findByText('Save')).toBeEnabled()
})

it('keeps the preview and annotation data when signs fail', async () => {
  let reject!: (error: Error) => void
  signService.associateSigns.mockReturnValueOnce(
    new Promise((_, fail) => {
      reject = fail
    }),
  )
  render(view())
  const image = await loadPreview()
  expect(screen.queryByText('Save')).not.toBeInTheDocument()
  act(() => reject(new Error('offline')))
  fireEvent.click(await screen.findByText('Retry signs'))
  expect(await screen.findByText('Save')).toBeEnabled()
  expect(screen.getByRole('img')).toBe(image)
  expect(fragmentService.findAnnotations).toHaveBeenCalledTimes(1)
  expect(fragmentService.reloadFragment).toHaveBeenCalledTimes(1)
  expect(media.binaryLoader.fetch).toHaveBeenCalledTimes(1)
})

it('requires selection, cancels generation on switch and ignores late responses', async () => {
  media = galleryServices([photo, second])
  let resolve!: () => void
  fragmentService.generateAnnotations.mockReturnValueOnce(
    new Promise((done) => {
      resolve = () => done({ ...initial, annotations })
    }),
  )
  render(view())
  const select = await screen.findByRole('combobox')
  expect(media.binaryLoader.fetch).not.toHaveBeenCalled()
  fireEvent.change(select, { target: { value: 'photo' } })
  await loadPreview()
  fireEvent.click(await screen.findByText('Generate Annotations'))
  const [, signal] = fragmentService.generateAnnotations.mock.calls[0]
  fireEvent.change(select, { target: { value: 'second' } })
  expect(signal?.aborted).toBe(true)
  await loadPreview()
  await act(async () => resolve())
  expect(screen.queryByTestId('annotation__box')).not.toBeInTheDocument()
  expect(media.binaryLoader.fetch).toHaveBeenLastCalledWith(
    { ...binding, mediaId: 'second', representation: 'display' },
    expect.any(AbortSignal),
  )
})

it('does not reselect the new primary after removal', async () => {
  media.repository.findByFragment
    .mockResolvedValueOnce([photo])
    .mockResolvedValue([second])
  fragmentService.findAnnotations.mockRejectedValueOnce(
    new ApiError('Removed', {}, 404),
  )
  render(view())
  fireEvent.click(await screen.findByText('Reload photographs'))
  expect(await screen.findByRole('combobox')).toHaveValue('')
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(fragmentService.findAnnotations).toHaveBeenCalledTimes(1)
})

it('requires matching text revisions', async () => {
  fragmentService.findAnnotations.mockResolvedValueOnce({
    ...initial,
    textRevision: 'b'.repeat(64),
  })
  render(view())
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'fragment text changed',
  )
  expect(screen.queryByText('Save')).not.toBeInTheDocument()
})

it('retains the unsaved draft and protects SPA navigation on conflict', async () => {
  media = galleryServices([photo, second])
  const confirm = jest.spyOn(window, 'confirm').mockReturnValue(false)
  const router = createMemoryRouter([
    { path: '/', element: view() },
    { path: '/away', element: <p>Left</p> },
  ])
  render(<RouterProvider router={router} />)
  fragmentService.updateAnnotations.mockRejectedValueOnce(
    new ApiError('Changed', {}, 409),
  )
  const select = await screen.findByRole('combobox')
  fireEvent.change(select, { target: { value: 'photo' } })
  await loadPreview()
  fireEvent.click(await screen.findByText('Generate Annotations'))
  await screen.findByTestId('annotation__box')
  fireEvent.change(select, { target: { value: 'second' } })
  expect(select).toHaveValue('photo')
  fireEvent.click(screen.getByText('Save'))
  fireEvent.click(await screen.findByText('Download draft'))
  expect(saveAs).toHaveBeenCalledWith(expect.any(Blob), 'annotation-draft.json')
  expect(screen.queryByRole('img')).not.toBeInTheDocument()
  expect(screen.queryByText('Save')).not.toBeInTheDocument()
  expect(fragmentService.updateAnnotations).toHaveBeenCalledWith({
    ...initial,
    annotations,
  })
  expect(
    fireEvent(window, new Event('beforeunload', { cancelable: true })),
  ).toBe(false)
  await act(async () => {
    await router.navigate('/away')
  })
  expect(confirm).toHaveBeenCalledTimes(2)
  expect(screen.queryByText('Left')).not.toBeInTheDocument()
  fireEvent.click(screen.getByText('Reload photographs'))
  expect(media.repository.findByFragment).toHaveBeenCalledTimes(1)
  confirm.mockReturnValue(true)
  await act(async () => {
    await router.navigate('/away')
  })
  await waitFor(() => expect(screen.getByText('Left')).toBeVisible())
})

it('drops late responses after the authorization scope changes', async () => {
  let reject!: (error: Error) => void
  media.repository.findByFragment.mockReturnValueOnce(
    new Promise((_, fail) => {
      reject = fail
    }),
  )
  const { rerender } = render(view())
  media = { ...galleryServices([photo]), sessionKey: 'new' }
  rerender(view())
  await loadPreview()
  await act(async () => reject(new ApiError('Access changed', {}, 403)))
  expect(await screen.findByText('Save')).toBeEnabled()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

it('ignores a late success and lets the current session retry a network error', async () => {
  let resolve!: () => void
  media.repository.findByFragment.mockReturnValueOnce(
    new Promise((done) => {
      resolve = () => done([second])
    }),
  )
  const { rerender } = render(view())
  media = { ...galleryServices([photo]), sessionKey: 'new' }
  fragmentService.findAnnotations.mockRejectedValueOnce(
    new ApiError('Offline', {}),
  )
  rerender(view())
  const image = await loadPreview()
  await act(async () => resolve())
  fireEvent.click(await screen.findByText('Retry annotations'))
  expect(await screen.findByText('Save')).toBeEnabled()
  expect(screen.getByRole('img')).toBe(image)
  expect(media.binaryLoader.fetch).toHaveBeenCalledTimes(1)
})
