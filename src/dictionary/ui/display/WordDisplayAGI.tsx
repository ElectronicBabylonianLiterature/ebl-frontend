import React from 'react'
import { Table } from 'react-bootstrap'
import compareAfO from 'dictionary/domain/compareWordAGI'
import { AkkadischeGlossareUndIndex } from 'dictionary/domain/Word'
import SanitizedHtml from 'dictionary/ui/display/SanitizedHtml'
import 'dictionary/ui/display/wordEntry.sass'

export function AGI({
  AkkadischeGlossareUndIndices,
}: {
  AkkadischeGlossareUndIndices: readonly AkkadischeGlossareUndIndex[]
}): JSX.Element {
  return (
    <Table size="sm" className="word-entry__table">
      <thead>
        <tr>
          <th>Form</th>
          <th>Note</th>
          <th>Discussed in</th>
          <th>Register</th>
        </tr>
      </thead>
      <tbody>
        {AkkadischeGlossareUndIndices.slice()
          .sort(compareAfO)
          .map((record, index) => (
            <tr key={index}>
              <td>
                <SanitizedHtml html={record.mainWord} />
              </td>
              <td>
                <SanitizedHtml html={record.note} />
              </td>
              <td>
                <SanitizedHtml html={record.reference} />
              </td>
              <td className="text-nowrap">{record.AfO}</td>
            </tr>
          ))}
      </tbody>
    </Table>
  )
}
