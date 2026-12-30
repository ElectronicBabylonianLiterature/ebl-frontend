import React, { PropsWithChildren } from 'react'
import 'dictionary/ui/display/wordEntry.sass'

export default function WordMetadataItem({
  label,
  children,
}: PropsWithChildren<{ label: string }>): JSX.Element {
  return (
    <div className="word-entry__metadata-item">
      <span className="word-entry__metadata-label">{label}:</span> {children}
    </div>
  )
}
