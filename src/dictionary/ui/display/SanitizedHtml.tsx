import React from 'react'
import DOMPurify from 'dompurify'

export default function SanitizedHtml({
  html,
  as: Container = 'span',
}: {
  html: string
  as?: 'span' | 'div'
}): JSX.Element {
  return (
    <Container dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />
  )
}
