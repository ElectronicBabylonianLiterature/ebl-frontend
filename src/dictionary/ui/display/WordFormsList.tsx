import React from 'react'
import { Form } from 'dictionary/domain/Word'
import { findWordSource, sortSourceCodes } from 'dictionary/domain/wordSources'
import { OtherForm } from 'dictionary/ui/display/WordDisplayParts'
import 'dictionary/ui/display/wordEntry.sass'

function FormSourceTags({ form }: { form: Form }): JSX.Element {
  return (
    <>
      {sortSourceCodes(form.origin ?? []).map((code) => (
        <abbr
          key={code}
          className="word-entry__tag"
          title={findWordSource(code).title}
        >
          {findWordSource(code).abbreviation}
        </abbr>
      ))}
      {form.isGhostWord && (
        <span
          className="word-entry__tag word-entry__tag--ghost"
          title="Ghost spelling: not an attested form"
        >
          ghost
        </span>
      )}
    </>
  )
}

export default function WordFormsList({
  forms,
}: {
  forms: readonly Form[]
}): JSX.Element {
  return (
    <>
      {forms.map((form, index) => (
        <React.Fragment key={index}>
          {index > 0 && ', '}
          <span className={form.isGhostWord ? 'word-entry__ghost-form' : ''}>
            <OtherForm {...form} />
            <FormSourceTags form={form} />
          </span>
        </React.Fragment>
      ))}
    </>
  )
}
