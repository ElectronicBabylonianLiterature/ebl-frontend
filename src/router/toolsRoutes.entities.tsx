import React, { ReactNode } from 'react'
import { Route } from 'router/compat'
import {
  sitemapDefaults,
  type BibliographySlugs,
  type DictionarySlugs,
  type RealiaSlugs,
  type SignSlugs,
} from 'router/sitemapConfig'
import { HeadTagsService } from 'router/head'
import NotFoundPage from 'NotFoundPage'
import type SignService from 'signs/application/SignService'
import type WordService from 'dictionary/application/WordService'
import type BibliographyService from 'bibliography/application/BibliographyService'
import type RealiaService from 'realia/application/RealiaService'
import RealiaDisplay from 'realia/ui/RealiaDisplay'
import type SumerianDictionaryService from 'sumerian-dictionary/application/SumerianDictionaryService'
import { sumerianWordDescription } from 'sumerian-dictionary/ui/sumerianDictionaryPage'
import Spinner from 'common/ui/Spinner'
import type { CachedMarkupService } from 'markup/application/MarkupService'
import type FragmentService from 'fragmentarium/application/FragmentService'
import type TextService from 'corpus/application/TextService'
import BibliographyViewer from 'bibliography/ui/BibliographyViewer'
import BibliographyEditor from 'bibliography/ui/BibliographyEditor'
import SignDisplay from 'signs/ui/display/SignDisplay'
import WordEditor from 'dictionary/ui/editor/WordEditor'
import WordDisplay from 'dictionary/ui/display/WordDisplay'
import type { TabId } from 'router/Tools'
import { decodeUriComponentSafely } from 'common/utils/decodeUriComponentSafely'

const SumerianWordDisplay = React.lazy(
  () => import('sumerian-dictionary/ui/SumerianWordDisplay'),
)

export const tabDescriptions: Record<TabId, string> = {
  signs:
    'Search and explore cuneiform signs with palaeographic details at the eBL.',
  dictionary:
    'Browse the Akkadian dictionary with CDA guide words and references at the eBL.',
  'sumerian-dictionary':
    'Search the Sumerian Dictionary of Attinger and ePSD2 lemmata at the eBL.',
  references:
    'Search the comprehensive bibliography of cuneiform publications at the eBL.',
  'afo-register':
    'Search the AfO-Register for Assyriology bibliographic references at the eBL.',
  realia:
    'Search the Dictionary of Realia for material culture and historical geography at the eBL.',
  dossiers:
    'Browse cuneiform fragment dossiers grouped by provenance and period at the eBL.',
  genres: 'Explore the genre classification of cuneiform fragments at the eBL.',
  'date-converter':
    'Convert between Babylonian and Julian/Gregorian calendar dates at the eBL.',
  'list-of-kings':
    'Reference list of Babylonian and Assyrian kings and dynasties at the eBL.',
  'cuneiform-converter':
    'Convert text to cuneiform script representations at the eBL.',
  map: 'Explore a map of cuneiform findspots and their associated fragments at the eBL.',
}

export function getEntityRoutes({
  sitemap,
  signService,
  wordService,
  textService,
  bibliographyService,
  realiaService,
  sumerianDictionaryService,
  cachedMarkupService,
  fragmentService,
  signSlugs,
  dictionarySlugs,
  bibliographySlugs,
  realiaSlugs,
}: {
  sitemap: boolean
  signService: SignService
  wordService: WordService
  textService: TextService
  bibliographyService: BibliographyService
  realiaService: RealiaService
  sumerianDictionaryService: SumerianDictionaryService
  cachedMarkupService: CachedMarkupService
  fragmentService: FragmentService
  signSlugs?: SignSlugs
  dictionarySlugs?: DictionarySlugs
  bibliographySlugs?: BibliographySlugs
  realiaSlugs?: RealiaSlugs
}): JSX.Element[] {
  return [
    <Route
      key="tools-realia-display"
      path="/tools/realia/:id"
      exact
      render={({ match }): ReactNode => {
        const entryId = decodeUriComponentSafely(match.params.id ?? '')
        return (
          <HeadTagsService
            title={`Realia: ${entryId} - eBL`}
            description="Dictionary of Realia entry at the electronic Babylonian Library (eBL)."
          >
            <RealiaDisplay realiaService={realiaService} id={entryId} />
          </HeadTagsService>
        )
      }}
      {...(sitemap && {
        ...sitemapDefaults,
        slugs: realiaSlugs,
      })}
    />,
    <Route
      key="tools-sumerian-dictionary-display"
      path="/tools/sumerian-dictionary/:id"
      exact
      render={({ match }): ReactNode => (
        <HeadTagsService
          title="Sumerian Dictionary - eBL"
          description={sumerianWordDescription}
        >
          <React.Suspense fallback={<Spinner />}>
            <SumerianWordDisplay
              sumerianDictionaryService={sumerianDictionaryService}
              markupService={cachedMarkupService}
              id={decodeUriComponentSafely(match.params.id ?? '')}
            />
          </React.Suspense>
        </HeadTagsService>
      )}
    />,
    <Route
      key="tools-sign-display"
      path="/tools/signs/:id"
      exact
      render={({ match }): ReactNode => (
        <HeadTagsService
          title="Cuneiform sign display: eBL"
          description="Detailed cuneiform sign information at the electronic Babylonian Library (eBL)."
        >
          <SignDisplay
            signService={signService}
            wordService={wordService}
            id={decodeUriComponentSafely(match.params.id ?? '')}
          />
        </HeadTagsService>
      )}
      {...(sitemap && {
        ...sitemapDefaults,
        slugs: signSlugs,
      })}
    />,
    <Route
      key="tools-dictionary-editor"
      path="/tools/dictionary/:id/edit"
      exact
      render={({ match }): ReactNode => (
        <WordEditor
          wordService={wordService}
          id={decodeUriComponentSafely(match.params.id ?? '')}
        />
      )}
    />,
    <Route
      key="tools-dictionary-display"
      path="/tools/dictionary/:id"
      exact
      render={({ match }): ReactNode => (
        <HeadTagsService
          title="Dictionary entry: eBL"
          description="electronic Babylonian Library (eBL) dictionary entry display"
        >
          <WordDisplay
            textService={textService}
            wordService={wordService}
            fragmentService={fragmentService}
            signService={signService}
            wordId={decodeUriComponentSafely(match.params.id ?? '')}
          />
        </HeadTagsService>
      )}
      {...(sitemap && {
        ...sitemapDefaults,
        slugs: dictionarySlugs,
      })}
    />,
    <Route
      key="tools-bibliography-editor-new"
      path="/tools/references/new-reference"
      exact
      render={(props): ReactNode => (
        <HeadTagsService
          title="Create Bibliography entry: eBL"
          description="Create bibliography entry in the electronic Babylonian Library (eBL)."
        >
          <BibliographyEditor
            bibliographyService={bibliographyService}
            {...props}
            create={true}
            match={{
              ...props.match,
              params: { id: '' },
            }}
          />
        </HeadTagsService>
      )}
    />,
    <Route
      key="tools-bibliography-viewer"
      path="/tools/references/:id"
      exact
      render={(props): ReactNode => (
        <HeadTagsService
          title="Bibliography entry: eBL"
          description="Bibliography entry at the electronic Library (eBL)."
        >
          <BibliographyViewer
            bibliographyService={bibliographyService}
            {...props}
          />
        </HeadTagsService>
      )}
      {...(sitemap && {
        ...sitemapDefaults,
        slugs: bibliographySlugs,
      })}
    />,
    <Route
      key="tools-bibliography-editor"
      path="/tools/references/:id/edit"
      exact
      render={(props): ReactNode => (
        <HeadTagsService
          title="Edit Bibliography entry: eBL"
          description="Edit bibliography entry at the electronic Library (eBL)."
        >
          <BibliographyEditor
            bibliographyService={bibliographyService}
            {...props}
          />
        </HeadTagsService>
      )}
    />,
    <Route
      key="ToolsNotFound"
      path="/tools/*"
      exact
      render={(): ReactNode => <NotFoundPage />}
    />,
  ]
}
