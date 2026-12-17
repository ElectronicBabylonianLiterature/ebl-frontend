import React from 'react'
import { Parser } from 'html-to-react'
import MarkdownAndHtmlToHtml from 'common/utils/MarkdownAndHtmlToHtml'
import ExternalLink from 'common/ui/ExternalLink'
import Reference from 'bibliography/domain/Reference'

import 'bibliography/ui/FullCitation.css'

export default function FullCitation({
  reference,
  showNotes = true,
}: {
  reference: Reference
  showNotes?: boolean
}): JSX.Element {
  const parser = Parser()
  const citation = reference.toHtml()
  const parsed = parser.parse(citation)
  return (
    <div>
      {reference.link && (
        <ExternalLink
          className="FullCitation__link"
          href={reference.link}
          title="Open in a new window."
          aria-label="Open in a new window."
        >
          <i className="fas fa-external-link-alt" aria-hidden="true" />
        </ExternalLink>
      )}
      {parsed}
      {showNotes && reference.notes && (
        <MarkdownAndHtmlToHtml
          markdownAndHtml={`[${reference.notes}]`}
          className="FullCitation__notes"
          container="span"
        />
      )}
    </div>
  )
}
