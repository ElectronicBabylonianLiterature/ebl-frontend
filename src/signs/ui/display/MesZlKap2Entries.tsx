import _ from 'lodash'
import React from 'react'
import { Alert, Button } from 'react-bootstrap'
import Spinner from 'common/ui/Spinner'
import MarkdownAndHtmlToHtml from 'common/utils/MarkdownAndHtmlToHtml'
import { MesZlKap2Entry } from 'signs/domain/Sign'
import {
  SECOND_APPENDIX,
  isSecondAppendixParagraph,
  mesZlToMarkup,
} from 'signs/domain/mesZlMarkup'
import MesZlText from 'signs/ui/display/MesZlText'
import { MesZlKap2State } from 'signs/ui/display/useMesZlKap2'

function withAppendixHeading(text: string): string {
  return text.startsWith(SECOND_APPENDIX) ? text : `${SECOND_APPENDIX}\n${text}`
}

function appendixHeading(entries: readonly MesZlKap2Entry[]): string {
  const [firstLine] = withAppendixHeading(entries[0].text).split('\n')
  return mesZlToMarkup(firstLine, { linkReferences: false }).head
}

function SecondAppendix({
  entries,
}: {
  entries: readonly MesZlKap2Entry[]
}): JSX.Element {
  return (
    <section className="MesZl__appendix" aria-label="MesZL Kap. II, 2. Anhang">
      <h3 className="MesZl__appendix-heading" lang="de">
        <MarkdownAndHtmlToHtml
          container="span"
          markdownAndHtml={appendixHeading(entries)}
        />
      </h3>
      {entries.map((entry) => (
        <MesZlText
          key={entry.number}
          text={withAppendixHeading(entry.text)}
          chapter="kap2"
          showHead={false}
        />
      ))}
    </section>
  )
}

function Kap2Error({ retry }: { retry?: () => void }): JSX.Element {
  const retryKeepingFocus = (
    event: React.MouseEvent<HTMLButtonElement>,
  ): void => {
    event.currentTarget
      .closest<HTMLElement>('[role="tabpanel"], [role="region"]')
      ?.focus()
    retry?.()
  }
  return (
    <Alert variant="danger" className="SignPage__meszl-error">
      <span>MesZL Kapitel Ⅱ could not be loaded.</span>
      {retry && (
        <Button variant="outline-danger" size="sm" onClick={retryKeepingFocus}>
          Try again
        </Button>
      )}
    </Alert>
  )
}

export default function MesZlKap2Entries({
  state,
}: {
  state: MesZlKap2State
}): JSX.Element {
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
      return <Kap2Error retry={state.retry} />
    default:
      return (
        <p className="SignPage__note">
          <Spinner>Loading Kapitel Ⅱ…</Spinner>
        </p>
      )
  }
}
