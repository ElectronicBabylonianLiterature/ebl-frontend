import { AuthenticationContext, useAuthentication } from 'auth/Auth'
import React from 'react'
import { ApiError } from 'http/ApiClient'
import AnnotationSession from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSession.testSupport'
import { fireEvent, render, screen } from '@testing-library/react'

import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import { galleryServices } from 'fragmentarium/ui/images/gallery.testSupport'
import {
  photo,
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

it.each([401, 403, 404])(
  'withholds a dirty draft when saving loses photo access (%i)',
  async (status: number): Promise<void> => {
    await start()
    fragmentService.updateAnnotations.mockRejectedValueOnce(
      new ApiError('Access denied', {}, status),
    )
    fireEvent.click(screen.getByText('Save'))
    expect(await screen.findByRole('alert')).toHaveTextContent('Access denied')
    expect(screen.queryByText('Download draft')).not.toBeInTheDocument()
    expect(screen.queryByText('Save')).not.toBeInTheDocument()
  },
)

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
