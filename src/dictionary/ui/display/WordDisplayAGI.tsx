import React, { useState } from 'react'
import { Button, Table } from 'react-bootstrap'
import compareAfO from 'dictionary/domain/compareWordAGI'
import { AkkadischeGlossareUndIndex } from 'dictionary/domain/Word'
import { lexicographicalIndexTitle } from 'dictionary/domain/lexicographicalIndex'
import SanitizedHtml from 'dictionary/ui/display/SanitizedHtml'
import 'dictionary/ui/display/wordEntry.sass'

function describeEntriesInIndex(inIndex: number, total: number): string {
  if (inIndex < total) {
    return `${inIndex} of the ${total} entries ${inIndex === 1 ? 'is' : 'are'}`
  }
  if (total === 1) {
    return 'The only entry is'
  }
  return total === 2 ? 'Both entries are' : `All ${total} entries are`
}

function toggleLabel(
  isExpanded: boolean,
  inIndex: number,
  total: number,
): string {
  if (!isExpanded) {
    return total === 1 ? 'Show the entry' : `Show all ${total} entries`
  }
  if (inIndex < total) {
    return 'Show fewer entries'
  }
  return total === 1 ? 'Hide the entry' : 'Hide the entries'
}

function AgiTable({
  records,
}: {
  records: readonly AkkadischeGlossareUndIndex[]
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
        {records.map((record, index) => (
          <tr key={index}>
            <td>
              <SanitizedHtml html={record.mainWord} />
            </td>
            <td>
              <SanitizedHtml html={record.note} />
            </td>
            <td>
              <SanitizedHtml html={record.reference} />
              {record.isInIndex && (
                <span className="word-entry__in-index">also in the Index</span>
              )}
            </td>
            <td className="text-nowrap">{record.AfO}</td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}

/** The entries that also stand in the index are hidden until asked for. */
export function AGI({
  AkkadischeGlossareUndIndices,
}: {
  AkkadischeGlossareUndIndices: readonly AkkadischeGlossareUndIndex[]
}): JSX.Element {
  const [isExpanded, setIsExpanded] = useState(false)
  const records = AkkadischeGlossareUndIndices.slice().sort(compareAfO)
  const ownRecords = records.filter(({ isInIndex }) => !isInIndex)
  const total = records.length
  const inIndex = total - ownRecords.length
  const shown = isExpanded ? records : ownRecords
  return (
    <>
      {shown.length > 0 && <AgiTable records={shown} />}
      {inIndex > 0 && (
        <p className="word-entry__more-entries">
          {describeEntriesInIndex(inIndex, total)} also in the{' '}
          {lexicographicalIndexTitle}.{' '}
          <Button
            variant="outline-secondary"
            size="sm"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {toggleLabel(isExpanded, inIndex, total)}
          </Button>
        </p>
      )}
    </>
  )
}
