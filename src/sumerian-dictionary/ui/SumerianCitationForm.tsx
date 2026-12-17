import React, { useEffect, useState } from 'react'
import MarkupService from 'markup/application/MarkupService'
import Markup from 'transliteration/ui/markup'
import { MarkupPart } from 'transliteration/domain/markup'
import { splitCitationForm } from 'sumerian-dictionary/domain/sumerianWordHelpers'

export function CitationFormText({
  citationForm,
}: {
  citationForm: string
}): JSX.Element {
  return (
    <span className="SumerianDictionary__translit">
      {splitCitationForm(citationForm).map((piece, index) =>
        piece.determinative ? (
          <sup key={index}>{piece.text}</sup>
        ) : (
          <React.Fragment key={index}>{piece.text}</React.Fragment>
        ),
      )}
    </span>
  )
}

function useCitationMarkup(
  atf: string,
  markupService: MarkupService,
): readonly MarkupPart[] {
  const [parts, setParts] = useState<readonly MarkupPart[]>([])
  useEffect(() => {
    setParts([])
    if (!atf) {
      return
    }
    const abortController = new AbortController()
    markupService
      .fromString(`@sux{${atf}}`, abortController.signal)
      .then(setParts)
      .catch(() => setParts([]))
    return (): void => abortController.abort()
  }, [atf, markupService])
  return parts
}

export default function SumerianCitationForm({
  citationForm,
  atf,
  markupService,
}: {
  citationForm: string
  atf: string
  markupService: MarkupService
}): JSX.Element {
  const parts = useCitationMarkup(atf, markupService)
  return parts.length > 0 ? (
    <Markup
      parts={parts}
      container="span"
      className="SumerianDictionary__atf-citation-form"
    />
  ) : (
    <CitationFormText citationForm={citationForm} />
  )
}
