import React from 'react'
import { Nav, Tab } from 'react-bootstrap'
import MesZlText from 'signs/ui/display/MesZlText'
import { MesZlChapter, isMesZlChapter } from 'signs/ui/display/mesZlChapter'
import {
  BorgerFontCredit,
  MesZlSourceCard,
  mesZlChapters,
} from 'signs/ui/display/MesZlSource'
import MesZlKap2Entries from 'signs/ui/display/MesZlKap2Entries'
import { MesZlKap2State } from 'signs/ui/display/useMesZlKap2'
import useFocusLossReport from 'signs/ui/display/useFocusLossReport'

const tabsId = 'sign-meszl'
const chapters: readonly MesZlChapter[] = ['kap3', 'kap2']

export function chapterTabId(chapter: MesZlChapter): string {
  return `${tabsId}-tab-${chapter}`
}

export function ChapterContent({
  chapter,
  kap3,
  kap2,
}: {
  chapter: MesZlChapter
  kap3: string
  kap2: MesZlKap2State
}): JSX.Element {
  return (
    <>
      {chapter === 'kap2' ? (
        <MesZlKap2Entries state={kap2} />
      ) : (
        <MesZlText text={kap3} chapter="kap3" />
      )}
      <MesZlSourceCard chapter={chapter} />
      <BorgerFontCredit />
    </>
  )
}

export default function MesZlChapterTabs({
  kap3,
  kap2,
  activeChapter,
  onSelect,
  onRemovedWithFocus,
}: {
  kap3: string
  kap2: MesZlKap2State
  activeChapter: MesZlChapter
  onSelect: (chapter: MesZlChapter) => void
  onRemovedWithFocus: () => void
}): JSX.Element {
  const container = useFocusLossReport(onRemovedWithFocus)
  return (
    <div ref={container}>
      <Tab.Container
        id={tabsId}
        activeKey={activeChapter}
        onSelect={(key): void => {
          if (isMesZlChapter(key)) {
            onSelect(key)
          }
        }}
        transition={false}
        mountOnEnter
        unmountOnExit
      >
        <Nav
          variant="tabs"
          className="SignPage__meszl-tabs"
          aria-label="MesZL chapters"
        >
          {chapters.map((chapter) => (
            <Nav.Item key={chapter}>
              <Nav.Link as="button" type="button" eventKey={chapter} lang="de">
                {mesZlChapters[chapter].tab}
              </Nav.Link>
            </Nav.Item>
          ))}
        </Nav>
        <Tab.Content className="SignPage__meszl-body SignPage__meszl-body--tabbed">
          {chapters.map((chapter) => (
            <Tab.Pane key={chapter} eventKey={chapter} tabIndex={0}>
              <ChapterContent chapter={chapter} kap3={kap3} kap2={kap2} />
            </Tab.Pane>
          ))}
        </Tab.Content>
      </Tab.Container>
    </div>
  )
}
