import React from 'react'
import { WordCreation } from 'dictionary/domain/Word'
import { findWordSource } from 'dictionary/domain/wordSources'
import { Markdown } from 'common/ui/Markdown'
import 'dictionary/ui/display/wordEntry.sass'

export default function WordCreationNotice({
  createdFrom,
}: {
  createdFrom: WordCreation
}): JSX.Element {
  return (
    <div className="word-entry__notice" role="note">
      <strong>New in eBL.</strong> Created from{' '}
      <em>{findWordSource(createdFrom.source).title}</em>.
      {createdFrom.note && <Markdown text={createdFrom.note} />}
    </div>
  )
}
