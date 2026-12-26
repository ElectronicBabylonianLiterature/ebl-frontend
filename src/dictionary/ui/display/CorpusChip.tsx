import React, { PropsWithChildren } from 'react'
import ExternalLink from 'common/ui/ExternalLink'
import 'dictionary/ui/display/wordEntry.sass'

export default function CorpusChip({
  href,
  name,
  title,
  children,
}: PropsWithChildren<{
  href: string
  name: string
  title: string
}>): JSX.Element {
  return (
    <ExternalLink className="word-entry__corpus" href={href} title={title}>
      <span className="word-entry__corpus-name">{name}</span>
      {children && (
        <span className="word-entry__corpus-detail">{children}</span>
      )}
    </ExternalLink>
  )
}
