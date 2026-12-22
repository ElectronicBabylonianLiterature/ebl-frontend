import React, { useMemo } from 'react'
import _ from 'lodash'
import AppContent from 'common/ui/AppContent'
import AboutInlineLink from 'common/ui/AboutInlineLink'
import useAccessDuringRenewal from 'auth/useAccessDuringRenewal'
import getSearchCacheScope from 'auth/searchCacheScope'
import SearchForm, {
  SearchFormProps,
  isValidNumber,
} from 'fragmentarium/ui/SearchForm'
import { SectionCrumb, TextCrumb } from 'common/ui/Breadcrumbs'
import 'fragmentarium/ui/search/FragmentariumSearch.css'
import { FragmentQuery, FragmentSearchCriteria } from 'query/FragmentQuery'
import WordService from 'dictionary/application/WordService'
import { SearchResult } from 'fragmentarium/ui/search/FragmentariumSearchResult'
import { CorpusSearchResult } from 'corpus/ui/search/CorpusSearchResult'
import TextService from 'corpus/application/TextService'
import { Col, Row, Tab, Tabs } from 'react-bootstrap'
import { CorpusQuery } from 'query/CorpusQuery'
import DossiersService from 'dossiers/application/DossiersService'
import { SearchPagination } from 'fragmentarium/ui/search/pagination'
import useSearchTab from 'fragmentarium/ui/search/useSearchTab'
import { isValidFindspotId } from 'fragmentarium/ui/SearchForm.state'

type Props = Pick<
  SearchFormProps,
  'fragmentService' | 'fragmentSearchService' | 'bibliographyService'
> & {
  fragmentQuery: FragmentSearchCriteria
  pagination: SearchPagination
  dossiersService: DossiersService
  wordService: WordService
  textService: TextService
  activeTab: string
}

export const linesToShow = 5

const transportPaginationFields = ['limit', 'offset', 'count'] as const

function hasNonDefaultValues(query: FragmentQuery | CorpusQuery) {
  return !_(query)
    .omit('lemmaOperator')
    .omit(transportPaginationFields)
    .omitBy((value: string | number | undefined) => !value && value !== 0)
    .isEmpty()
}

function FragmentariumSearch({
  fragmentService,
  dossiersService,
  fragmentSearchService,
  bibliographyService,
  fragmentQuery,
  pagination,
  wordService,
  textService,
  activeTab,
}: Props): JSX.Element {
  const {
    auth: authentication,
    authenticated,
    subject,
    paused,
    restoring,
    hasAccess: canRead,
  } = useAccessDuringRenewal((session) => session.isAllowedToReadFragments())
  const { selectedTab, selectTab } = useSearchTab(activeTab)
  const { lemmas, lemmaOperator, transliteration } = fragmentQuery
  const corpusQuery: CorpusQuery = useMemo(
    () =>
      _.pickBy(
        { lemmas, lemmaOperator, transliteration },
        (value): boolean => value !== undefined,
      ),
    [lemmas, lemmaOperator, transliteration],
  )
  const hasCorpusCriteria = hasNonDefaultValues(corpusQuery)

  const isValidLibraryQuery =
    isValidNumber(fragmentQuery.number) &&
    isValidFindspotId(fragmentQuery.findspotId)
  const showResults =
    (isValidLibraryQuery && hasNonDefaultValues(fragmentQuery)) ||
    hasCorpusCriteria

  return (
    <AppContent
      crumbs={[new SectionCrumb('Library'), new TextCrumb('Search')]}
      breadcrumbsFullWidth={false}
    >
      {canRead && (
        <section className="Library-search">
          {paused && (
            <p role="status">
              Search is paused while we restore access. Your search terms are
              kept here.
            </p>
          )}
          <header
            className="Library-search__header"
            key={JSON.stringify([authenticated, subject])}
          >
            <Row>
              <Col className="mx-auto">
                <div className="Library-search__search-header">
                  <fieldset disabled={paused} className="Library-search__form">
                    <SearchForm
                      fragmentSearchService={fragmentSearchService}
                      fragmentService={fragmentService}
                      dossiersService={dossiersService}
                      fragmentQuery={fragmentQuery}
                      wordService={wordService}
                      bibliographyService={bibliographyService}
                      showAdvancedSearch={true}
                    />
                  </fieldset>
                  <AboutInlineLink
                    to="/about/library"
                    label="Library"
                    className="Library-search__about-link"
                  />
                </div>
              </Col>
            </Row>
          </header>
          {showResults ? (
            <Tabs activeKey={selectedTab} onSelect={selectTab} justify>
              <Tab eventKey="library" title="Library">
                {isValidLibraryQuery ? (
                  <SearchResult
                    active={selectedTab === 'library'}
                    fragmentService={fragmentService}
                    dossiersService={dossiersService}
                    fragmentQuery={fragmentQuery}
                    pagination={pagination}
                  />
                ) : null}
              </Tab>
              <Tab eventKey="corpus" title="Corpus">
                {hasCorpusCriteria ? (
                  <CorpusSearchResult
                    key={getSearchCacheScope(authentication)}
                    active={selectedTab === 'corpus'}
                    textService={textService}
                    corpusQuery={corpusQuery}
                  />
                ) : (
                  <p>
                    Enter a transliteration or lemma search to search the
                    Corpus.
                  </p>
                )}
              </Tab>
            </Tabs>
          ) : (
            <Row>
              <Col className="fragment-result__match-info">
                Search for fragments and chapters in the Library.
              </Col>
            </Row>
          )}
        </section>
      )}
      {restoring && <p>Waiting for access to Library search to be restored.</p>}
      {!canRead && !restoring && <p>Please log in to browse the Library.</p>}
    </AppContent>
  )
}

export default FragmentariumSearch
