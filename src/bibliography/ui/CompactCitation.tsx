import React from 'react'
import _ from 'lodash'
import InlineMarkdown from 'common/ui/InlineMarkdown'
import Reference from 'bibliography/domain/Reference'
import Citation from 'bibliography/domain/Citation'
import referencePopover from 'bibliography/ui/referencePopover'

const ReferenceDetails = ({ reference }: { reference: Reference }) => {
  const linesCited =
    reference.linesCited.length > 0
      ? ` [l. ${reference.linesCited.join(', ')}]`
      : ''
  return (
    <span className="reference-popover__interactive">
      {reference.pages}
      {linesCited}
    </span>
  )
}

function hasFallbackDetails(reference: Reference): boolean {
  return Boolean(
    reference.pages || reference.linesCited.length > 0 || reference.notes,
  )
}

function FallbackReferenceDetails({
  reference,
}: {
  reference: Reference
}): JSX.Element {
  const linesCited =
    reference.linesCited.length > 0
      ? ` [l. ${reference.linesCited.join(', ')}]`
      : ''

  return (
    <>
      {reference.pages}
      {linesCited}
      {reference.notes && (
        <>
          {' ['}
          <InlineMarkdown source={reference.notes} />
          {']'}
        </>
      )}
    </>
  )
}

function FallbackReferences({
  references,
}: {
  references: readonly Reference[]
}): JSX.Element {
  const primaryReference = references[0]
  const details = references.filter(hasFallbackDetails)

  return (
    <span className="reference-summary-fallback">
      {primaryReference.id || 'Unknown reference'}
      {details.length > 0 && ': '}
      {details.map((reference, index) => (
        <React.Fragment key={index}>
          {index > 0 && '; '}
          <FallbackReferenceDetails reference={reference} />
        </React.Fragment>
      ))}
      <span className="type-abbreviation">
        {` (${primaryReference.typeAbbreviation})`}
      </span>
    </span>
  )
}

const PopoverReferenceDetails = referencePopover(ReferenceDetails)

const SingleReferenceEntry = ({ reference }: { reference: Reference }) => {
  return (
    <span className="reference-popover__interactive">
      <InlineMarkdown source={Citation.for(reference).getMarkdown()} />
      <span className="type-abbreviation">
        {` (${reference.typeAbbreviation})`}
      </span>
    </span>
  )
}

const PopoverSingleReference = referencePopover(SingleReferenceEntry)

const PopoverReferenceDetailsWithoutNotes = referencePopover(ReferenceDetails, {
  showNotes: false,
})

const PopoverSingleReferenceWithoutNotes = referencePopover(
  SingleReferenceEntry,
  { showNotes: false },
)

function InlineNote({ reference }: { reference: Reference }): JSX.Element {
  return reference.notes ? (
    <span className="compact-citation__note">
      {': '}
      <InlineMarkdown source={reference.notes} />
    </span>
  ) : (
    <></>
  )
}

interface Props {
  references: readonly Reference[]
  inlineNotes?: boolean
}

export default function CompactCitation({
  references,
  inlineNotes = false,
}: Props): JSX.Element {
  const primaryReference = _.head(references)

  if (!primaryReference) {
    return <></>
  }

  if (primaryReference.hasUnresolvedDocument) {
    return <FallbackReferences references={references} />
  }

  if (references.length === 1) {
    return inlineNotes ? (
      <>
        <PopoverSingleReferenceWithoutNotes reference={primaryReference} />
        <InlineNote reference={primaryReference} />
      </>
    ) : (
      <PopoverSingleReference reference={primaryReference} />
    )
  }

  const DetailsPopover = inlineNotes
    ? PopoverReferenceDetailsWithoutNotes
    : PopoverReferenceDetails

  const headerReference = primaryReference.setPages('').setLinesCited([])
  const headerMarkdown = Citation.for(headerReference)
    .getMarkdown()
    .trim()
    .replace(/:$/, '')

  const hasDetails = references.some(
    (reference) => reference.pages || reference.linesCited.length > 0,
  )

  return (
    <>
      <InlineMarkdown source={headerMarkdown} />
      {hasDetails && ': '}
      {references.map((reference, index) => (
        <React.Fragment key={index}>
          {index > 0 && '; '}
          <DetailsPopover reference={reference} />
          {inlineNotes && <InlineNote reference={reference} />}
        </React.Fragment>
      ))}
      <span className="type-abbreviation">
        {` (${primaryReference.typeAbbreviation})`}
      </span>
    </>
  )
}
