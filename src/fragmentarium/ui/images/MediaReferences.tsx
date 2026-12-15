import React from 'react'
import Reference, { ReferenceType } from 'bibliography/domain/Reference'
import Citation from 'bibliography/ui/Citation'
import type { MediaReference, MediaResource } from 'fragmentarium/domain/media'

function citationFor(
  mediaReference: MediaReference,
  type: ReferenceType,
  fragmentReferences: readonly Reference[],
): Reference | undefined {
  const document = fragmentReferences.find(
    (reference) => reference.document.id === mediaReference.id,
  )?.document
  return document
    ? new Reference(
        type,
        mediaReference.pages ?? '',
        mediaReference.notes ?? '',
        [],
        document,
      )
    : undefined
}

function UnresolvedReference({
  reference,
}: {
  reference: MediaReference
}): JSX.Element {
  return (
    <>
      {reference.id}
      {reference.pages && `, ${reference.pages}`}
      {reference.notes && ` [${reference.notes}]`}
    </>
  )
}

export default function MediaReferences({
  media,
  fragmentReferences,
}: {
  media: MediaResource
  fragmentReferences: readonly Reference[]
}): JSX.Element | null {
  if (media.references.length === 0) {
    return null
  }
  return (
    <ul className="MediaViewer__references" aria-label="Media references">
      {media.references.map((mediaReference, index) => {
        const reference = citationFor(
          mediaReference,
          media.type,
          fragmentReferences,
        )
        return (
          <li key={`${mediaReference.id}-${index}`}>
            {reference ? (
              <Citation reference={reference} />
            ) : (
              <UnresolvedReference reference={mediaReference} />
            )}
          </li>
        )
      })}
    </ul>
  )
}
