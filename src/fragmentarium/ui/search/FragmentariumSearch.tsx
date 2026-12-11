import React, { useContext, useMemo, useState } from 'react'
import _ from 'lodash'
import AppContent from 'common/ui/AppContent'
import AboutInlineLink from 'common/ui/AboutInlineLink'
import { useAuthentication } from 'auth/Auth'
import getSearchCacheScope from 'auth/searchCacheScope'
import SessionContext from 'auth/SessionContext'
import SearchForm, {
  SearchFormProps,
  isValidNumber,
} from 'fragmentarium/ui/SearchForm'
import { SectionCrumb, TextCrumb } from 'common/ui/Breadcrumbs'
import { isSessionRenewalUnresolved } from 'auth/Session'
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
  const authentication = useAuthentication()
  const session = useContext(SessionContext)
  const authenticated = authentication.isAuthenticated()
  const subject = authenticated ? authentication.getUser().sub : undefined
  const canRead = session.isAllowedToReadFragments()
  const renewalPending = isSessionRenewalUnresolved(session)
  const readableSubject = canRead ? subject : undefined
  const [lastReadableSubject, setLastReadableSubject] =
    useState(readableSubject)
  const keepDraft =
    renewalPending && subject !== undefined && subject === lastReadableSubject
  if (!keepDraft && readableSubject !== lastReadableSubject) {
    setLastReadableSubject(readableSubject)
  }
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
      {(canRead || keepDraft) && (
        <section className="Library-search" hidden={!canRead}>
          <header
            className="Library-search__header"
            key={JSON.stringify([authenticated, subject])}
          >
            <Row>
              <Col className="mx-auto">
                <div className="Library-search__search-header">
                  <div className="Library-search__form">
                    <SearchForm
                      fragmentSearchService={fragmentSearchService}
                      fragmentService={fragmentService}
                      dossiersService={dossiersService}
                      fragmentQuery={fragmentQuery}
                      wordService={wordService}
                      bibliographyService={bibliographyService}
                      showAdvancedSearch={true}
                    />
                  </div>
                  <AboutInlineLink
                    to="/about/library"
                    label="Library"
                    className="Library-search__about-link"
                  />
                </div>
              </Col>
            </Row>
          </header>
          {canRead &&
            (showResults ? (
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
            ))}
        </section>
      )}
      {!canRead && <p>Please log in to browse the Library.</p>}
    </AppContent>
  )
}

export default FragmentariumSearch
