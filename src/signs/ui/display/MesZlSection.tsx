import _ from 'lodash'
import React, { useLayoutEffect, useRef } from 'react'
import { Alert, Nav, Tab } from 'react-bootstrap'
import Spinner from 'common/ui/Spinner'
import MesZlText, { MesZlChapter } from 'signs/ui/display/MesZlText'
import {
  BorgerFontCredit,
  MesZlSourceCard,
  mesZlChapters,
} from 'signs/ui/display/MesZlSource'
import { MesZlKap2State } from 'signs/ui/display/useMesZlKap2'
import { isPendingOrNonEmpty } from 'common/hooks/useRequestState'
import MarkdownAndHtmlToHtml from 'common/utils/MarkdownAndHtmlToHtml'
import { MesZlKap2Entry } from 'signs/domain/Sign'
import {
  SECOND_APPENDIX,
  isSecondAppendixParagraph,
  mesZlToMarkup,
} from 'signs/domain/mesZlMarkup'

function appendixHeading(entries: readonly MesZlKap2Entry[]): string {
  const [firstLine] = entries[0].text.split('\n')
  return mesZlToMarkup(
    firstLine.startsWith(SECOND_APPENDIX) ? firstLine : SECOND_APPENDIX,
    { linkReferences: false },
  ).head
}

function SecondAppendix({
  entries,
}: {
  entries: readonly MesZlKap2Entry[]
}): JSX.Element {
  return (
    <section className="MesZl__appendix" aria-label="MesZL Kap. II, 2. Anhang">
      <h4 className="MesZl__appendix-heading" lang="de">
        <MarkdownAndHtmlToHtml
          container="span"
          markdownAndHtml={appendixHeading(entries)}
        />
      </h4>
      {entries.map((entry) => (
        <MesZlText
          key={entry.number}
          text={entry.text}
          chapter="kap2"
          showHead={false}
        />
      ))}
    </section>
  )
}

function Kap2Entries({ state }: { state: MesZlKap2State }): JSX.Element {
  switch (state.status) {
    case 'loaded': {
      const [appendix, entries] = _.partition(state.data, (entry) =>
        isSecondAppendixParagraph(entry.number),
      )
      return (
        <>
          {entries.map((entry) => (
            <MesZlText key={entry.number} text={entry.text} chapter="kap2" />
          ))}
          {appendix.length > 0 && <SecondAppendix entries={appendix} />}
        </>
      )
    }
    case 'error':
      return (
        <Alert variant="danger">MesZL Kapitel Ⅱ could not be loaded.</Alert>
      )
    default:
      return (
        <p className="SignPage__note">
          <Spinner>Loading Kapitel Ⅱ…</Spinner>
        </p>
      )
  }
}

function ChapterContent({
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
        <Kap2Entries state={kap2} />
      ) : (
        <MesZlText text={kap3} chapter="kap3" />
      )}
      <MesZlSourceCard chapter={chapter} />
      <BorgerFontCredit />
    </>
  )
}

function ChapterTabs({
  kap3,
  kap2,
  onRemovedWithFocus,
}: {
  kap3: string
  kap2: MesZlKap2State
  onRemovedWithFocus: () => void
}): JSX.Element {
  const chapters: readonly MesZlChapter[] = ['kap3', 'kap2']
  const container = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const element = container.current
    return () => {
      if (element?.contains(document.activeElement)) {
        onRemovedWithFocus()
      }
    }
  }, [onRemovedWithFocus])
  return (
    <div ref={container}>
      <Tab.Container
        id="sign-meszl"
        defaultActiveKey="kap3"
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

export default function MesZlSection({
  kap3,
  kap2,
}: {
  kap3: string
  kap2: MesZlKap2State
}): JSX.Element | null {
  const showKap2 = isPendingOrNonEmpty(kap2)
  const body = useRef<HTMLDivElement>(null)
  const focusLost = useRef(false)
  const onRemovedWithFocus = useRef(() => {
    focusLost.current = true
  }).current
  useLayoutEffect(() => {
    if (focusLost.current) {
      focusLost.current = false
      body.current?.focus()
    }
  })
  if (kap3 && showKap2) {
    return (
      <ChapterTabs
        kap3={kap3}
        kap2={kap2}
        onRemovedWithFocus={onRemovedWithFocus}
      />
    )
  }
  if (!kap3 && !showKap2) {
    return null
  }
  return (
    <div
      className="SignPage__meszl-body"
      ref={body}
      tabIndex={-1}
      role="region"
      aria-label="MesZL"
    >
      <ChapterContent
        chapter={kap3 ? 'kap3' : 'kap2'}
        kap3={kap3}
        kap2={kap2}
      />
    </div>
  )
}
