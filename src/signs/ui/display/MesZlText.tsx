import React from 'react'
import { useHistory } from 'router/compat'
import MarkdownAndHtmlToHtml from 'common/utils/MarkdownAndHtmlToHtml'
import { mesZlParagraphsMarkup, mesZlToMarkup } from 'signs/domain/mesZlMarkup'
import { MesZlChapter } from 'signs/ui/display/mesZlChapter'
import useMesZlLocationState from 'signs/ui/display/useMesZlLocationState'
import { citationHref, citationIndex } from 'signs/ui/display/useCitationFocus'
import 'signs/ui/display/MesZl.sass'

export type { MesZlChapter } from 'signs/ui/display/mesZlChapter'

const MODIFIER_KEYS = ['metaKey', 'ctrlKey', 'shiftKey', 'altKey'] as const

function isPlainLeftClick(event: React.MouseEvent): boolean {
  return event.button === 0 && !MODIFIER_KEYS.some((key) => event[key])
}

function internalReference(event: React.MouseEvent): HTMLAnchorElement | null {
  const reference = (event.target as HTMLElement).closest<HTMLAnchorElement>(
    'a.MesZl__reference',
  )
  return reference && reference.origin === window.location.origin
    ? reference
    : null
}

export default function MesZlText({
  text,
  chapter,
  showHead = true,
}: {
  text: string
  chapter: MesZlChapter
  showHead?: boolean
}): JSX.Element {
  const history = useHistory()
  const { remember } = useMesZlLocationState()
  const { head, paragraphs } = mesZlToMarkup(text)
  const followReference = (event: React.MouseEvent<HTMLElement>): void => {
    const reference = internalReference(event)
    if (reference && isPlainLeftClick(event)) {
      event.preventDefault()
      const index = citationIndex(reference)
      if (index !== null) {
        remember({
          mesZlChapter: chapter,
          mesZlCitation: {
            chapter,
            index,
            href: citationHref(reference),
          },
        })
      }
      history.push({
        pathname: reference.pathname,
        search: reference.search,
      })
    }
  }
  return (
    <article
      className={`MesZl MesZl--${chapter}`}
      lang="de"
      onClick={followReference}
    >
      {showHead && (
        <MarkdownAndHtmlToHtml className="MesZl__head" markdownAndHtml={head} />
      )}
      {paragraphs.length > 0 && (
        <MarkdownAndHtmlToHtml
          markdownAndHtml={mesZlParagraphsMarkup(paragraphs)}
        />
      )}
    </article>
  )
}
