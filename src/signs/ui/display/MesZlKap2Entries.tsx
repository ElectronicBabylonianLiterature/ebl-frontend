import React from 'react'
import { Alert, Button } from 'react-bootstrap'
import Spinner from 'common/ui/Spinner'
import MarkdownAndHtmlToHtml from 'common/utils/MarkdownAndHtmlToHtml'
import { MesZlKap2Entry } from 'signs/domain/Sign'
import { SECOND_APPENDIX, mesZlToMarkup } from 'signs/domain/mesZlMarkup'
import MesZlText from 'signs/ui/display/MesZlText'
import { MesZlKap2Part, MesZlKap2State } from 'signs/ui/display/useMesZlKap2'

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

function PartError({
  label,
  retry,
}: {
  label: string
  retry?: () => void
}): JSX.Element {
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
      <span>MesZL {label} could not be loaded.</span>
      {retry && (
        <Button variant="outline-danger" size="sm" onClick={retryKeepingFocus}>
          Try again
        </Button>
      )}
    </Alert>
  )
}

function Part({
  part,
  label,
  children,
}: {
  part: MesZlKap2Part
  label: string
  children: (entries: readonly MesZlKap2Entry[]) => JSX.Element | null
}): JSX.Element | null {
  switch (part.status) {
    case 'loaded':
      return children(part.data)
    case 'error':
      return <PartError label={label} retry={part.retry} />
    case 'loading':
      return (
        <p className="SignPage__note">
          <Spinner>Loading {label}…</Spinner>
        </p>
      )
    default:
      return null
  }
}

export default function MesZlKap2Entries({
  state,
}: {
  state: MesZlKap2State
}): JSX.Element {
  return (
    <>
      <Part part={state.entries} label="Kapitel Ⅱ">
        {(entries): JSX.Element => (
          <>
            {entries.map((entry) => (
              <MesZlText key={entry.number} text={entry.text} chapter="kap2" />
            ))}
          </>
        )}
      </Part>
      <Part part={state.appendix} label="Kapitel Ⅱ, 2. Anhang">
        {(appendix): JSX.Element | null =>
          appendix.length > 0 ? <SecondAppendix entries={appendix} /> : null
        }
      </Part>
    </>
  )
}
