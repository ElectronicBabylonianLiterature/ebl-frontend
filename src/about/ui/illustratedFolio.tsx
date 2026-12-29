import React from 'react'
import AboutFigure from 'about/ui/AboutFigure'
import { FolioEntry } from 'about/ui/FolioEntry'
import MarkupParagraph from 'about/ui/MarkupParagraph'
import { MarkdownParagraph } from 'common/ui/Markdown'

type Paragraph = { markup: string } | { markdown: string }

export default function illustratedFolio({
  initials,
  title,
  figure,
  paragraphs,
}: Pick<FolioEntry, 'initials' | 'title'> & {
  figure: Omit<React.ComponentProps<typeof AboutFigure>, 'children'>
  paragraphs: readonly Paragraph[]
}): FolioEntry {
  return {
    initials,
    title,
    content: (markupService) => (
      <>
        <AboutFigure {...figure}>{figure.alt}</AboutFigure>
        {paragraphs.map((paragraph) =>
          'markup' in paragraph ? (
            <MarkupParagraph
              key={paragraph.markup}
              markupService={markupService}
              text={paragraph.markup}
            />
          ) : (
            <MarkdownParagraph
              key={paragraph.markdown}
              text={paragraph.markdown}
            />
          ),
        )}
      </>
    ),
  }
}
