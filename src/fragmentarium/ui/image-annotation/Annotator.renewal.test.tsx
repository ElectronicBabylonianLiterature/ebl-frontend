import { AuthenticationContext, useAuthentication } from 'auth/Auth'
import React from 'react'
import { saveAs } from 'file-saver'
import { ApiError } from 'http/ApiClient'
import AnnotationSession from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSession.testSupport'
import { fireEvent, render, screen } from '@testing-library/react'

import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import { galleryServices } from 'fragmentarium/ui/images/gallery.testSupport'
import {
  photo,
  loadEditablePreview,
  loadPreview,
} from 'fragmentarium/ui/image-annotation/annotation.testSupport'
import {
  editor,
  initial,
  fragmentService,
  annotations,
} from 'fragmentarium/ui/image-annotation/annotator.testSupport'

jest.mock('file-saver', () => ({ saveAs: jest.fn() }))
let media: ReturnType<typeof galleryServices>
beforeEach(() => {
  media = galleryServices([photo])
})

function Editor({ subject }: { subject: string }) {
  const auth = useAuthentication()
  return (
    <AuthenticationContext.Provider
      value={{
        ...auth,
        isAuthenticated: () => true,
        getUser: () => {
          if (!subject) throw new Error('Identity unavailable')
          return { sub: subject }
        },
      }}
    >
      <MediaGalleryContext.Provider value={media}>
        <AnnotationSession>{editor}</AnnotationSession>
      </MediaGalleryContext.Provider>
    </AuthenticationContext.Provider>
  )
}

async function start() {
  const { rerender } = render(<Editor subject="editor" />)
  await loadPreview()
  fireEvent.click(await screen.findByText('Generate Annotations'))
  await screen.findByTestId('annotation__box')
  media = { ...galleryServices([photo]), sessionKey: 'new' }
  return (subject = 'editor') => rerender(<Editor subject={subject} />)
}

it('restores dirty boxes only after the same subject revalidates the photo and revisions', async () => {
  const renew = await start()
  renew()
  expect(screen.queryByTestId('annotation__box')).not.toBeInTheDocument()
  await loadPreview()
  expect(await screen.findByTestId('annotation__box')).toBeInTheDocument()
  expect(screen.getByText(/Unsaved changes/)).toBeVisible()
  expect(fragmentService.findAnnotations).toHaveBeenCalledTimes(2)
  fragmentService.updateAnnotations.mockResolvedValueOnce({
    ...initial,
    annotations,
    annotationRevision: 3,
  })
  fireEvent.click(screen.getByText('Save'))
  await screen.findByText('Save')
  expect(fragmentService.updateAnnotations).toHaveBeenCalledWith({
    ...initial,
    annotations,
  })
})

it.each(['different', ''])(
  'withholds the previous draft for an unverified or different user (%s)',
  async (subject) => {
    const renew = await start()
    renew(subject)
    await loadPreview()
    expect(await screen.findByText('Save')).toBeEnabled()
    expect(screen.queryByTestId('annotation__box')).not.toBeInTheDocument()
  },
)

async function rejectDirtySave(
  status: number,
  message: string,
): Promise<() => void> {
  const renew = await start()
  expect(screen.getByText(/Unsaved changes/)).toBeVisible()
  fragmentService.updateAnnotations.mockRejectedValueOnce(
    new ApiError(message, {}, status),
  )
  fireEvent.click(screen.getByText('Save'))
  expect(await screen.findByRole('alert')).toHaveTextContent(message)
  expect(fragmentService.updateAnnotations).toHaveBeenCalledWith({
    ...initial,
    annotations,
  })
  return renew
}

it.each([401, 403, 404])(
  'discards a denied draft even after the same user regains access (%i)',
  async (status: number): Promise<void> => {
    const message = status === 404 ? 'Photo not found' : 'Access denied'
    const renew = await rejectDirtySave(status, message)
    expect(screen.queryByText('Download draft')).not.toBeInTheDocument()
    expect(screen.queryByText('Save')).not.toBeInTheDocument()

    renew()
    await loadEditablePreview()
    expect(fragmentService.findAnnotations).toHaveBeenCalledTimes(2)
    expect(screen.getByText('Save')).toBeEnabled()
    expect(screen.queryByTestId('annotation__box')).not.toBeInTheDocument()
    expect(screen.queryByText(/Unsaved changes/)).not.toBeInTheDocument()
  },
)

it('retains the unsaved box across renewal after a transient save failure', async (): Promise<void> => {
  const renew = await rejectDirtySave(503, 'Busy')
  expect(await screen.findByText('Save')).toBeEnabled()
  renew()
  await loadEditablePreview()
  expect(screen.getByTestId('annotation__box')).toBeInTheDocument()
  expect(screen.getByText(/Unsaved changes/)).toBeVisible()
})

it('downloads the unsaved box and its original revisions on a save conflict', async (): Promise<void> => {
  await rejectDirtySave(409, 'Changed')
  expect(screen.queryByText('Save')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Download draft' }))
  const download = saveAs as jest.Mock<void, [Blob, string]>
  expect(download).toHaveBeenCalledTimes(1)
  const [blob, name] = download.mock.calls[0]
  expect(name).toBe('annotation-draft.json')
  const text = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(blob)
  })
  expect(JSON.parse(text)).toMatchObject({
    ...initial,
    annotations: annotations.map(({ geometry, data }) => ({ geometry, data })),
  })
})

it('keeps stale drafts separate on annotation changes', async () => {
  const renew = await start()
  fragmentService.findAnnotations.mockResolvedValueOnce({
    ...initial,
    annotationRevision: 3,
  })
  renew()
  expect(await screen.findByText('Download draft')).toBeEnabled()
  expect(screen.queryByTestId('annotation__box')).not.toBeInTheDocument()
  expect(screen.queryByText('Save')).not.toBeInTheDocument()
})

it('discards the draft when the annotation lookup masks a denial', async () => {
  const renew = await start()
  fragmentService.findAnnotations.mockRejectedValueOnce(
    new ApiError('Photograph unavailable', {}, 404),
  )
  renew()
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Photograph unavailable',
  )
  expect(screen.queryByText('Download draft')).not.toBeInTheDocument()

  media = { ...galleryServices([photo]), sessionKey: 'restored' }
  renew()
  await loadEditablePreview()
  expect(screen.queryByTestId('annotation__box')).not.toBeInTheDocument()
  expect(screen.queryByText(/Unsaved changes/)).not.toBeInTheDocument()
})

it('withholds the previous draft if the new session cannot read the fragment', async () => {
  const renew = await start()
  fragmentService.findAnnotations.mockResolvedValueOnce({
    ...initial,
    annotationRevision: 3,
  })
  let reject!: (error: Error) => void
  fragmentService.fetchFreshFragment.mockReturnValueOnce(
    new Promise((_, fail) => {
      reject = fail
    }),
  )
  renew()
  await loadPreview()
  expect(screen.queryByText('Download draft')).not.toBeInTheDocument()
  reject(new ApiError('Access denied', {}, 403))
  expect(await screen.findByRole('alert')).toHaveTextContent('Access denied')
  expect(screen.queryByText('Download draft')).not.toBeInTheDocument()
})
