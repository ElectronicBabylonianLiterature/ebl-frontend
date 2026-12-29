import React from 'react'
import { render } from '@testing-library/react'
import { createSearchElement } from 'fragmentarium/ui/search/FragmentariumSearch.element.testSupport'
import FragmentSearchService from 'fragmentarium/application/FragmentSearchService'
import MemorySession, { Session } from 'auth/Session'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import WordService from 'dictionary/application/WordService'
import FragmentService from 'fragmentarium/application/FragmentService'
import BibliographyService from 'bibliography/application/BibliographyService'
import { FragmentQuery } from 'query/FragmentQuery'
import { CorpusQueryItem } from 'query/QueryResult'
import TextService from 'corpus/application/TextService'
import DossiersService from 'dossiers/application/DossiersService'
import { createFragmentCardSummary } from 'test-support/fragment-query-summary'
import { withPreviewLines } from 'test-support/fragment-query-preview'
import PropTypes from 'prop-types'

jest.mock('fragmentarium/application/FragmentSearchService')
jest.mock('dictionary/application/WordService')
jest.mock('fragmentarium/application/FragmentService')
jest.mock('corpus/application/TextService')
jest.mock('bibliography/application/BibliographyService')
jest.mock('dossiers/application/DossiersService')

function MockChapter({ chapter }: { chapter: CorpusQueryItem }) {
  return <div>{chapter.name}</div>
}

MockChapter.propTypes = { chapter: PropTypes.object.isRequired }
jest.mock('corpus/ui/search/CorpusChapterResult', () => ({
  __esModule: true,
  default: MockChapter,
}))

export function queryResult(lines = 2, hasNextPage = false) {
  const fragment = fragmentFactory.build({ hasPhoto: false, dossiers: [] })
  return {
    items: [
      {
        museumNumber: fragment.number,
        matchingLines: [1, 2],
        matchCount: lines,
        fragment: withPreviewLines(fragment),
        cardSummary: createFragmentCardSummary(),
        thumbnailPath: null,
      },
    ],
    matchCountTotal: lines,
    hasNextPage,
  }
}

export function createFragmentariumSearchHarness(
  session: Session = new MemorySession(['read:fragments']),
) {
  const fragmentSearchService = new (FragmentSearchService as jest.Mock<
    jest.Mocked<FragmentSearchService>
  >)()
  const wordService = new (WordService as jest.Mock<jest.Mocked<WordService>>)()
  const textService = new (TextService as jest.Mock<jest.Mocked<TextService>>)()
  const bibliographyService = new (BibliographyService as jest.Mock<
    jest.Mocked<BibliographyService>
  >)()
  const dossiersService = new (DossiersService as jest.Mock<
    jest.Mocked<DossiersService>
  >)()
  const fragmentService = new (FragmentService as jest.Mock<
    jest.Mocked<FragmentService>
  >)()

  fragmentService.fetchPeriods.mockResolvedValue([])
  fragmentService.fetchGenres.mockResolvedValue([])
  fragmentService.fetchProvenances.mockResolvedValue([])
  fragmentService.findThumbnail.mockResolvedValue({ blob: null })
  dossiersService.fetchFilteredDossiers.mockResolvedValue([])
  dossiersService.queryByIds.mockResolvedValue([])
  wordService.findAll.mockResolvedValue([])
  textService.query.mockResolvedValue({ items: [], matchCountTotal: null })

  const services = {
    fragmentSearchService,
    wordService,
    textService,
    bibliographyService,
    dossiersService,
    fragmentService,
    session,
  }

  function buildSearchElement(
    query: Partial<FragmentQuery>,
    activeTab: string,
  ): JSX.Element {
    return createSearchElement(services, query, activeTab)
  }

  function renderSearch(
    query: Partial<FragmentQuery> = {},
    activeTab = 'library',
  ): ReturnType<typeof render> {
    return render(buildSearchElement(query, activeTab))
  }

  return {
    ...services,
    renderSearch,
    buildSearchElement,
  }
}

export type FragmentariumSearchHarness = ReturnType<
  typeof createFragmentariumSearchHarness
>
