import React, { ReactNode } from 'react'
import _ from 'lodash'
import { parse } from 'common/utils/queryString'
import { Route } from 'router/compat'
import { Location } from 'history'
import SessionContext from 'auth/SessionContext'
import FragmentView from 'fragmentarium/ui/fragment/FragmentView'
import Fragmentarium from 'fragmentarium/ui/front-page/Fragmentarium'
import FragmentariumSearch from 'fragmentarium/ui/search/FragmentariumSearch'
import FragmentSearchService from 'fragmentarium/application/FragmentSearchService'
import FragmentLineToVecRanking from 'fragmentarium/ui/line-to-vec/FragmentLineToVecRanking'
import TagSignsView from 'fragmentarium/ui/image-annotation/TagSignsView'
import TextService from 'corpus/application/TextService'
import FragmentService from 'fragmentarium/application/FragmentService'
import WordService from 'dictionary/application/WordService'
import SignService from 'signs/application/SignService'
import { FragmentSlugs, sitemapDefaults } from 'router/sitemapConfig'
import { HeadTagsService } from 'router/head'
import BibliographyService from 'bibliography/application/BibliographyService'
import { FindspotService } from 'fragmentarium/application/FindspotService'
import AfoRegisterService from 'afo-register/application/AfoRegisterService'
import NotFoundPage from 'NotFoundPage'
import DossiersService from 'dossiers/application/DossiersService'
import RecordView from 'fragmentarium/ui/fragment/RecordView'
import {
  parseSearchCriteria,
  parseSearchPagination,
} from 'fragmentarium/ui/search/pagination'
import { decodeUriComponentSafely } from 'common/utils/decodeUriComponentSafely'

function parseStringParam(location: Location, param: string): string | null {
  const value = parse(location.search)[param]
  return _.isArray(value) ? value.join('') : value
}

type RouteMatch = { params: Record<string, string | undefined> }

function parseFragmentParams(
  match: RouteMatch,
  location: Location,
): {
  number: string
  folioName: string | null
  folioNumber: string | null
  tab: string | null
  activeLine: string
} {
  return {
    number: decodeUriComponentSafely(match.params['id'] ?? ''),
    folioName: parseStringParam(location, 'folioName'),
    folioNumber: parseStringParam(location, 'folioNumber'),
    tab: parseStringParam(location, 'tab'),
    activeLine: decodeUriComponentSafely(location.hash.replace(/^#/, '')),
  }
}

export default function FragmentariumRoutes({
  sitemap,
  fragmentService,
  fragmentSearchService,
  afoRegisterService,
  dossiersService,
  textService,
  wordService,
  findspotService,
  signService,
  bibliographyService,
  fragmentSlugs,
}: {
  sitemap: boolean
  fragmentService: FragmentService
  fragmentSearchService: FragmentSearchService
  textService: TextService
  wordService: WordService
  findspotService: FindspotService
  afoRegisterService: AfoRegisterService
  dossiersService: DossiersService
  signService: SignService
  bibliographyService: BibliographyService
  fragmentSlugs?: FragmentSlugs
}): JSX.Element[] {
  return [
    <Route
      key="FragmentariumSearch"
      path="/library/search"
      exact
      render={(routeProps): ReactNode => {
        const fragmentQuery = parseSearchCriteria(routeProps.location.search)
        return (
          <HeadTagsService
            title="Library search: eBL"
            description="Search for cuneiform manuscripts in the electronic Babylonian Library (eBL)."
          >
            <FragmentariumSearch
              fragmentSearchService={fragmentSearchService}
              fragmentService={fragmentService}
              fragmentQuery={fragmentQuery}
              pagination={parseSearchPagination(routeProps.location.search)}
              bibliographyService={bibliographyService}
              wordService={wordService}
              textService={textService}
              dossiersService={dossiersService}
              activeTab={_.trimStart(routeProps.location.hash, '#')}
            />
          </HeadTagsService>
        )
      }}
    />,
    <Route
      key="FragmentLineToVecRanking"
      path="/library/:id/match"
      exact
      render={({ match }): ReactNode => (
        <HeadTagsService
          title="Library line to vector ranking: eBL"
          description="Library line to vector ranking in the electronic Babylonian Library (eBL)."
        >
          <FragmentLineToVecRanking
            fragmentService={fragmentService}
            number={decodeUriComponentSafely(match.params.id ?? '')}
          />
        </HeadTagsService>
      )}
    />,
    <Route
      key="TagSignsView"
      path="/library/:id/annotate"
      exact
      render={({ match }): ReactNode => (
        <TagSignsView
          signService={signService}
          fragmentService={fragmentService}
          number={decodeUriComponentSafely(match.params.id ?? '')}
        />
      )}
    />,
    <Route
      key="FragmentRecordView"
      path="/library/:id/record"
      exact
      render={({ match }): ReactNode => (
        <HeadTagsService
          title={`Record of ${match.params.id}`}
          description="Fragment record in the electronic Babylonian Library (eBL)."
        >
          <RecordView
            fragmentService={fragmentService}
            number={decodeUriComponentSafely(match.params.id ?? '')}
          />
        </HeadTagsService>
      )}
    />,
    <Route
      key="FragmentView"
      path="/library/:id"
      exact
      render={({ match, location }): ReactNode => (
        <SessionContext.Consumer>
          {(session) => (
            <HeadTagsService
              title="Fragment display: eBL"
              description="Fragment display in the electronic Babylonian Library (eBL)."
            >
              <FragmentView
                fragmentService={fragmentService}
                fragmentSearchService={fragmentSearchService}
                wordService={wordService}
                findspotService={findspotService}
                afoRegisterService={afoRegisterService}
                dossiersService={dossiersService}
                session={session}
                {...parseFragmentParams(match, location)}
              />
            </HeadTagsService>
          )}
        </SessionContext.Consumer>
      )}
      {...(sitemap && {
        ...sitemapDefaults,
        slugs: fragmentSlugs,
      })}
    />,
    <Route
      key="Library"
      path="/library"
      exact
      render={(): ReactNode => (
        <HeadTagsService
          title="Library: eBL"
          description={`The electronic Babylonian Library (eBL) project is dedicated to reconstructing Babylonian
         literature, using the thousands of fragmented clay tablets discovered in Nineveh in 1850.
          The initiative compiles and makes searchable transliterations of all texts, helping 
          scholars identify and utilize these pieces.
          The eBL, an ongoing effort involving numerous scholars and institutions,
          aims to save Ancient Mesopotamian literature from obscurity.`}
        >
          <Fragmentarium
            wordService={wordService}
            fragmentService={fragmentService}
            fragmentSearchService={fragmentSearchService}
            dossiersService={dossiersService}
            bibliographyService={bibliographyService}
          />
        </HeadTagsService>
      )}
      {...(sitemap && sitemapDefaults)}
    />,
    <Route
      key="FragmentariumNotFound"
      path="/library/*"
      render={(): ReactNode => <NotFoundPage />}
    />,
  ]
}
