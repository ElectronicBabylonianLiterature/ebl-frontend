import React from 'react'
import 'signs/ui/search/Signs.sass'
import { Link } from 'react-router-dom'
import MarkdownAndHtmlToHtml from 'common/utils/MarkdownAndHtmlToHtml'
import { MesZlSourceCard } from 'signs/ui/display/MesZlSource'
import { mesZlToMarkup } from 'signs/domain/mesZlMarkup'
import 'signs/ui/display/CuneiformFonts.css'
import 'signs/ui/display/MesZl.sass'

function splitMesZl(
  mesZl: string,
  cutOff: number,
): { mesZlHeadMarkdown: string; mesZlBodyMarkdown: string } {
  const excerpt = mesZl.split('\n').slice(0, cutOff).join('\n')
  const { head, paragraphs } = mesZlToMarkup(excerpt, { linkReferences: false })
  return { mesZlHeadMarkdown: head, mesZlBodyMarkdown: paragraphs.join('\n\n') }
}

export default function MesZlContent({
  signName,
  mesZl,
  cutOff = Number.POSITIVE_INFINITY,
}: {
  signName: string
  mesZl: string
  cutOff?: number
}): JSX.Element | null {
  const { mesZlHeadMarkdown, mesZlBodyMarkdown } = splitMesZl(mesZl, cutOff)
  return (
    <div className="MesZl--kap3" lang="de">
      <div className={'mesZL__popover'}>
        <pre>
          {mesZlHeadMarkdown && (
            <MarkdownAndHtmlToHtml
              className={'text-center'}
              markdownAndHtml={mesZlHeadMarkdown}
            />
          )}
        </pre>
      </div>
      {mesZlBodyMarkdown && (
        <MarkdownAndHtmlToHtml
          className="MesZl"
          markdownAndHtml={mesZlBodyMarkdown}
        />
      )}
      {mesZl.split('\n').length > cutOff && (
        <div className="text-center">
          <br />
          <strong>
            <Link to={`/signs/${encodeURIComponent(signName)}`}>
              (Read more ...)
            </Link>
          </strong>

          <br />
          <br />
        </div>
      )}
      <MesZlSourceCard chapter="kap3" />
    </div>
  )
}
