import React, { useContext, useEffect, useState } from 'react'
import { Container, Row, Col, Nav } from 'react-bootstrap'
import classNames from 'classnames'
import { Link, useLocation } from 'react-router-dom'
import SessionContext from 'auth/SessionContext'
import AppContent from 'common/ui/AppContent'
import { isPlainLeftClick } from 'common/utils/pointerClicks'
import 'router/tools.sass'
import type MarkupService from 'markup/application/MarkupService'
import type SignService from 'signs/application/SignService'
import type WordService from 'dictionary/application/WordService'
import type BibliographyService from 'bibliography/application/BibliographyService'
import type AfoRegisterService from 'afo-register/application/AfoRegisterService'
import type RealiaService from 'realia/application/RealiaService'
import type SumerianDictionaryService from 'sumerian-dictionary/application/SumerianDictionaryService'
import type FragmentService from 'fragmentarium/application/FragmentService'
import type DossiersService from 'dossiers/application/DossiersService'
import type { FindspotService } from 'fragmentarium/application/FindspotService'
import { useHistory } from 'router/compat'
import useScrollToHash from 'common/hooks/useScrollToHash'
import {
  TabId,
  tabConfig,
  getCurrentTab,
  getDisplayTitle,
  getToolsBreadcrumbs,
  isTabVisible,
} from 'router/toolsConfig'
import { getContent } from 'router/toolsContent'

export {
  tabIds,
  getCurrentTab,
  getDisplayTitle,
  getToolsBreadcrumbs,
} from 'router/toolsConfig'
export type { TabId } from 'router/toolsConfig'

const compactNavigationTabs: readonly (TabId | undefined)[] = [
  'map',
  'sumerian-dictionary',
]

function hasCompactNavigation(tab: TabId | undefined): boolean {
  return compactNavigationTabs.includes(tab)
}

export default function Tools({
  markupService,
  signService,
  wordService,
  bibliographyService,
  afoRegisterService,
  realiaService,
  sumerianDictionaryService,
  dossiersService,
  fragmentService,
  findspotService,
  activeTab,
}: {
  markupService: MarkupService
  signService: SignService
  wordService: WordService
  bibliographyService: BibliographyService
  afoRegisterService: AfoRegisterService
  realiaService: RealiaService
  sumerianDictionaryService: SumerianDictionaryService
  dossiersService: DossiersService
  fragmentService: FragmentService
  findspotService: FindspotService
  activeTab?: TabId
}): JSX.Element {
  const session = useContext(SessionContext)
  const history = useHistory()
  const location = useLocation()
  const [selectedTab, setSelectedTab] = useState(activeTab)

  const handleSelect = (newTab: TabId) => {
    if (newTab === selectedTab) {
      return
    }

    setSelectedTab(newTab)
  }

  useEffect(() => {
    setSelectedTab(activeTab)
  }, [activeTab])

  useScrollToHash(location.hash)

  const currentTab = getCurrentTab(selectedTab)
  const displayTitle = getDisplayTitle(selectedTab)
  const visibleTabs = tabConfig.filter((tab) => isTabVisible(tab.id, session))
  const selectableTabs = tabConfig.filter(
    (tab) => tab.id === selectedTab || isTabVisible(tab.id, session),
  )

  return (
    <AppContent
      crumbs={getToolsBreadcrumbs(displayTitle, selectedTab)}
      title="Tools"
    >
      <Container
        className={classNames('tools-container', {
          'tools-container--compact-navigation':
            hasCompactNavigation(selectedTab),
        })}
      >
        <Row>
          <Col xs={12} md={3} className="tools-sidebar">
            {hasCompactNavigation(selectedTab) ? (
              <label className="tools-compact-navigation">
                Choose a tool
                <select
                  className="form-select"
                  value={selectedTab}
                  onChange={(event) => {
                    const tab = event.currentTarget.value as TabId
                    handleSelect(tab)
                    history.push(`/tools/${tab}`)
                  }}
                >
                  {selectableTabs.map((tab) => (
                    <option key={tab.id} value={tab.id}>
                      {tab.title}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <Nav className="flex-column tools-nav">
              {visibleTabs.map((tab) => (
                <Nav.Link
                  key={tab.id}
                  as={Link}
                  to={`/tools/${tab.id}`}
                  className={`tools-nav__item ${
                    selectedTab === tab.id ? 'active' : ''
                  }`}
                  onClick={(event: React.MouseEvent) => {
                    if (isPlainLeftClick(event)) {
                      handleSelect(tab.id)
                    }
                  }}
                >
                  <span className="tools-nav__icon" aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span className="tools-nav__title">{tab.title}</span>
                </Nav.Link>
              ))}
            </Nav>
          </Col>

          <Col xs={12} md={9} className="tools-content">
            {selectedTab && currentTab && (
              <div className="tools-content__header">
                <span className="tools-content__icon" aria-hidden="true">
                  {currentTab.icon}
                </span>
                <h2 className="tools-content__title">{currentTab.title}</h2>
              </div>
            )}
            <div className="tools-content__body">
              {getContent({
                activeTab: selectedTab,
                markupService,
                signService,
                wordService,
                bibliographyService,
                afoRegisterService,
                realiaService,
                sumerianDictionaryService,
                dossiersService,
                fragmentService,
                findspotService,
                history,
                location,
                match: { params: {}, isExact: true, path: '', url: '' },
              })}
            </div>
          </Col>
        </Row>
      </Container>
    </AppContent>
  )
}
