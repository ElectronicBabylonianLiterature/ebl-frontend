import React from 'react'
import ResizeObserver from 'resize-observer-polyfill'
import { MemoryRouter } from 'react-router-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import FakeApi from 'test-support/FakeApi'
import { fragmentDto } from 'test-support/test-fragment'
import { annotationsDto } from 'test-support/test-annotation'
import { produce } from 'immer'
import mockObjectUrl from 'test-support/mockObjectUrl'
import TagSignsView from 'fragmentarium/ui/image-annotation/TagSignsView'
import MemorySession from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import { breadcrumbs, getServices } from 'test-support/appDriverHelpers'

import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import ApiMediaBinaryLoader from 'fragmentarium/infrastructure/ApiMediaBinaryLoader'
import ApiMediaRepository from 'fragmentarium/infrastructure/ApiMediaRepository'
import {
  photo,
  imageSize,
} from 'fragmentarium/ui/image-annotation/annotation.testSupport'
global.ResizeObserver = ResizeObserver

mockObjectUrl('mock url')

const fragmentWithoutReferences = produce(fragmentDto, (draft) => {
  draft.references = []
})
const fragmentNumber = 'Test.Fragment'
class AnnotationApi extends FakeApi {
  expectDisplay() {
    return this.expectGet(`/media?fragment=${fragmentNumber}`, {
      media: [photo],
    }).expectGet(
      `/media/photo/display?fragment=${fragmentNumber}&revision=one`,
      new Blob(['display'], { type: 'image/jpeg' }),
      true,
    )
  }
}
let fakeApi: FakeApi

async function renderAnnotateView(): Promise<void> {
  fakeApi = new AnnotationApi()
    .expectDisplay()
    .expectFragment({
      ...fragmentWithoutReferences,
      hasPhoto: false,
      textRevision: 'a'.repeat(64),
    })
    .expectAnnotations(fragmentNumber, annotationsDto, 'photo', 'one')
  const { fragmentService, signService } = getServices(fakeApi.client)

  render(
    <MemoryRouter>
      <SessionContext.Provider
        value={new MemorySession(['read:fragments', 'annotate:fragments'])}
      >
        <MediaGalleryContext.Provider
          value={{
            repository: new ApiMediaRepository(fakeApi.client),
            binaryLoader: new ApiMediaBinaryLoader(fakeApi.client),
          }}
        >
          <TagSignsView
            number={fragmentNumber}
            fragmentService={fragmentService}
            signService={signService}
          />
        </MediaGalleryContext.Provider>
      </SessionContext.Provider>
    </MemoryRouter>,
  )

  const image = await screen.findByRole('img', { name: fragmentNumber })
  imageSize(image)
  fireEvent.load(image)
  await screen.findByRole('button', { name: 'Save' })
}

afterEach(() => {
  fakeApi.verifyExpectations()
})

describe('Display annotate view', () => {
  test('Breadcrumbs', async () => {
    await renderAnnotateView()

    breadcrumbs.expectCrumbs(['eBL', 'Library', fragmentNumber, 'Tag Signs'])
  })

  test('Fragment crumb', async () => {
    await renderAnnotateView()

    breadcrumbs.expectCrumb(fragmentNumber, `/library/${fragmentNumber}`)
  })

  test('renders heading and image annotation controls', async () => {
    await renderAnnotateView()

    expect(screen.getByRole('heading', { name: /Tag Signs/i })).toBeVisible()
    expect(screen.getAllByRole('img').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Save' })).toBeVisible()
  })
})

it('requires annotation permission even on direct navigation', () => {
  fakeApi = new FakeApi()
  const { fragmentService, signService } = getServices(fakeApi.client)
  render(
    <MemoryRouter>
      <SessionContext.Provider value={new MemorySession(['read:fragments'])}>
        <TagSignsView
          number={fragmentNumber}
          fragmentService={fragmentService}
          signService={signService}
        />
      </SessionContext.Provider>
    </MemoryRouter>,
  )
  expect(screen.getByText(/annotation permission/)).toBeVisible()
  expect(fakeApi.client.fetchBlob).not.toHaveBeenCalled()
})
