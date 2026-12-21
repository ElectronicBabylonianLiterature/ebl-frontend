import React, { ReactNode } from 'react'
import { Redirect, Route } from 'router/compat'

import BibliographyService from 'bibliography/application/BibliographyService'
import { LoadingStatus } from 'common/ui/Spinner'
import TextService from 'corpus/application/TextService'
import FragmentService from 'fragmentarium/application/FragmentService'
import WordService from 'dictionary/application/WordService'
import ChapterView from 'corpus/ui/ChapterView'
import { ChapterId } from 'transliteration/domain/chapter-id'
import { stageFromAbbreviation } from 'common/utils/period'
import { TextId } from 'transliteration/domain/text-id'
import TextView from 'corpus/ui/TextView'
import Corpus, { genres } from 'corpus/ui/Corpus'
import { sitemapDefaults, ChapterSlugs, TextSlugs } from 'router/sitemapConfig'
import MarkupService from 'markup/application/MarkupService'
import { HeadTagsService } from 'router/head'
import NotFoundPage from 'NotFoundPage'
import withSearchAndHash from 'router/withSearchAndHash'
import unavailableRoute from 'router/unavailableRoute'

const ChapterEditLiteView = React.lazy(() =>
  import('corpus/ui/edit-lite/ChapterEditLiteView').catch(() =>
    unavailableRoute('chapter editor'),
  ),
)

function parseChapterId(params): ChapterId {
  return {
    textId: parseTextId(params),
    stage: decodeURIComponent(stageFromAbbreviation(params.stage)),
    name: decodeURIComponent(params.chapter),
  }
}

function parseTextId(params): TextId {
  return {
    genre: decodeURIComponent(params.genre),
    category: parseInt(decodeURIComponent(params.category)),
    index: parseInt(decodeURIComponent(params.index)),
  }
}

export default function CorpusRoutes({
  sitemap,
  textService,
  fragmentService,
  wordService,
  bibliographyService,
  markupService,
  textSlugs,
  chapterSlugs,
}: {
  sitemap: boolean
  textService: TextService
  fragmentService: FragmentService
  wordService: WordService
  bibliographyService: BibliographyService
  markupService: MarkupService
  textSlugs?: TextSlugs
  chapterSlugs?: ChapterSlugs
}): JSX.Element[] {
  return [
    <Route
      key="ChapterEditLiteView"
      path="/corpus/:genre/:category/:index/:stage/:chapter/edit"
      exact
      render={({ match, location }): ReactNode => (
        <React.Suspense
          fallback={<LoadingStatus>Loading chapter editor…</LoadingStatus>}
        >
          <ChapterEditLiteView
            textService={textService}
            bibliographyService={bibliographyService}
            fragmentService={fragmentService}
            id={parseChapterId(match.params)}
            search={location.search}
          />
        </React.Suspense>
      )}
    />,
    <Route
      key="ChapterEditLiteRedirect"
      path="/corpus/:genre/:category/:index/:stage/:chapter/edit-lite"
      exact
      render={({ location }): ReactNode => (
        <Redirect
          to={withSearchAndHash(
            location.pathname.replace(/\/edit-lite\/?$/, '/edit'),
            location.search,
            location.hash,
          )}
        />
      )}
    />,
    <Route
      key="ChapterView"
      path="/corpus/:genre/:category/:index/:stage/:chapter"
      exact
      render={({ match, location }): ReactNode => (
        <HeadTagsService
          title="Chapter display: eBL"
          description="Text Chapter in the electronic Babylonian Library (eBL) Corpus."
        >
          <ChapterView
            textService={textService}
            wordService={wordService}
            markupService={markupService}
            id={parseChapterId(match.params)}
            activeLine={decodeURIComponent(location.hash.replace(/^#/, ''))}
          />
        </HeadTagsService>
      )}
      {...(sitemap && {
        ...sitemapDefaults,
        slugs: chapterSlugs,
      })}
    />,
    <Route
      key="TextView"
      path="/corpus/:genre/:category/:index"
      exact
      render={({ match }): ReactNode => (
        <HeadTagsService
          title="Text display: eBL"
          description="Text in the electronic Babylonian Library (eBL) Corpus."
        >
          <TextView
            textService={textService}
            fragmentService={fragmentService}
            id={parseTextId(match.params)}
          />
        </HeadTagsService>
      )}
      {...(sitemap && {
        ...sitemapDefaults,
        slugs: textSlugs,
      })}
    />,
    <Route
      key="Corpus"
      path="/corpus"
      exact
      render={(props): ReactNode => (
        <HeadTagsService
          title="Corpus catalogue: eBL"
          description="Catalogue of the electronic Babylonian Library (eBL) Corpus."
        >
          <Corpus textService={textService} {...props} />
        </HeadTagsService>
      )}
      {...(sitemap && sitemapDefaults)}
    />,
    <Route
      key="CorpusByGenre"
      path="/corpus/:genre"
      exact
      render={({ match }): ReactNode => (
        <HeadTagsService
          title="Corpus catalogue: eBL"
          description="Catalogue of the electronic Babylonian Library (eBL) Corpus."
        >
          <Corpus textService={textService} genre={match.params.genre} />
        </HeadTagsService>
      )}
      {...(sitemap && {
        ...sitemapDefaults,
        slugs: Object.values(genres).map((genre) => {
          return {
            genre: genre.genre,
          }
        }),
      })}
    />,
    <Route
      key="CorpusNotFound"
      path="/corpus/*"
      render={(): ReactNode => <NotFoundPage />}
    />,
  ]
}
