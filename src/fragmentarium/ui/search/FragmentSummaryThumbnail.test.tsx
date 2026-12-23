import React from 'react'
import { act, render, RenderResult, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import useNearViewport from 'common/hooks/useNearViewport'
import { DictionaryContext } from 'dictionary/ui/dictionary-context'
import WordService from 'dictionary/application/WordService'
import DossiersService from 'dossiers/application/DossiersService'
import FragmentService from 'fragmentarium/application/FragmentService'
import { MediaGalleryContext } from 'fragmentarium/application/MediaGalleryContext'
import { RecordEntry } from 'fragmentarium/domain/RecordEntry'
import type { MediaSummary } from 'fragmentarium/domain/media'
import { CompactFragmentCard } from 'fragmentarium/ui/front-page/LatestTransliterationCard'
import { FragmentLines } from 'fragmentarium/ui/search/FragmentariumSearchResultComponents'
import {
  galleryServices,
  mediaFixture,
} from 'fragmentarium/ui/images/gallery.testSupport'
import { ApiError } from 'http/ApiClient'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import mockObjectUrl from 'test-support/mockObjectUrl'

jest.mock('common/hooks/useNearViewport')
jest.mock('dictionary/application/WordService')
jest.mock('dossiers/application/DossiersService')
jest.mock('fragmentarium/application/FragmentService')

mockObjectUrl('blob:summary')

const fragmentNumber = 'K.1'
const thumbnailMedia = mediaFixture()
const primarySummary: MediaSummary = {
  count: 1,
  types: ['PHOTO'],
  primary: {
    id: thumbnailMedia.id,
    type: 'PHOTO',
    thumbnail: thumbnailMedia.representations.thumbnails.small,
  },
}
const viewport = useNearViewport as jest.MockedFunction<typeof useNearViewport>

function renderCard(
  card: 'search' | 'latest',
  services: ReturnType<typeof galleryServices>,
  mediaSummary: MediaSummary,
): RenderResult & {
  element: () => JSX.Element
  fragmentService: jest.Mocked<FragmentService>
} {
  const fragmentService = new (FragmentService as jest.Mock<
    jest.Mocked<FragmentService>
  >)()
  const dossiersService = new (DossiersService as jest.Mock<
    jest.Mocked<DossiersService>
  >)()
  const wordService = new (WordService as jest.Mock<jest.Mocked<WordService>>)()
  dossiersService.queryByIds.mockResolvedValue([])
  const fragment = fragmentFactory.build(
    { number: fragmentNumber, mediaSummary, hasPhoto: true, dossiers: [] },
    {
      associations: {
        record: [
          new RecordEntry({
            type: 'Transliteration',
            date: '2024-02-03T00:00:00.000Z',
            user: 'Tester',
          }),
        ],
      },
    },
  )
  const queryItem = {
    fragment,
    museumNumber: fragmentNumber,
    matchingLines: [1],
    matchCount: 1,
    thumbnailPath: '/fragments/K.1/thumbnail/small',
  }
  function element(): JSX.Element {
    return (
      <MemoryRouter>
        <DictionaryContext.Provider value={wordService}>
          <MediaGalleryContext.Provider value={services}>
            {card === 'search' ? (
              <FragmentLines
                queryItem={queryItem}
                fragmentService={fragmentService}
                dossiersService={dossiersService}
                linesToShow={3}
              />
            ) : (
              <CompactFragmentCard
                queryItem={queryItem}
                fragmentService={fragmentService}
              />
            )}
          </MediaGalleryContext.Provider>
        </DictionaryContext.Provider>
      </MemoryRouter>
    )
  }
  return { ...render(element()), element, fragmentService }
}

test.each(['search', 'latest'] as const)(
  'defers the %s card primary thumbnail until visible',
  async (card) => {
    const containerRef = jest.fn()
    viewport.mockReturnValue({ containerRef, isNearViewport: false })
    const services = galleryServices()
    const { element, rerender, fragmentService } = renderCard(
      card,
      services,
      primarySummary,
    )

    expect(screen.queryByAltText('Preview of K.1')).not.toBeInTheDocument()
    expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
    viewport.mockReturnValue({ containerRef, isNearViewport: true })
    rerender(element())

    expect(await screen.findByAltText('Preview of K.1')).toHaveAttribute(
      'src',
      'blob:summary',
    )
    expect(services.binaryLoader.fetch).toHaveBeenCalledWith(
      {
        fragmentNumber,
        mediaId: thumbnailMedia.id,
        representation: 'small',
      },
      expect.any(AbortSignal),
    )
    expect(services.repository.findByFragment).not.toHaveBeenCalled()
    expect(fragmentService.find).not.toHaveBeenCalled()
  },
)

test.each(['search', 'latest'] as const)(
  'ignores a legacy path on a visible %s card without a published thumbnail',
  (card) => {
    viewport.mockReturnValue({ containerRef: jest.fn(), isNearViewport: true })
    const services = galleryServices()
    const { fragmentService } = renderCard(card, services, {
      count: 1,
      types: ['PHOTO'],
      primary: { id: thumbnailMedia.id, type: 'PHOTO' },
    })

    expect(screen.getByText(fragmentNumber)).toBeInTheDocument()
    expect(screen.queryByAltText('Preview of K.1')).not.toBeInTheDocument()
    expect(services.binaryLoader.fetch).not.toHaveBeenCalled()
    expect(services.repository.findByFragment).not.toHaveBeenCalled()
    expect(fragmentService.find).not.toHaveBeenCalled()
  },
)

test('leaves a card empty when the selected thumbnail is denied', async () => {
  viewport.mockReturnValue({ containerRef: jest.fn(), isNearViewport: true })
  const services = galleryServices()
  services.binaryLoader.fetch.mockRejectedValue(
    new ApiError('Preview access denied', {}, 403),
  )
  const { fragmentService } = renderCard('search', services, primarySummary)

  await act(async () => undefined)
  expect(services.binaryLoader.fetch).toHaveBeenCalledTimes(1)
  expect(screen.queryByAltText('Preview of K.1')).not.toBeInTheDocument()
  expect(fragmentService.find).not.toHaveBeenCalled()
  expect(services.repository.findByFragment).not.toHaveBeenCalled()
})
