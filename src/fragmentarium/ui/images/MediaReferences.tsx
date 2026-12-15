import React from 'react'
import Reference, { ReferenceType } from 'bibliography/domain/Reference'
import Citation from 'bibliography/ui/Citation'
import InlineMarkdown from 'common/ui/InlineMarkdown'
import type { MediaReference, MediaResource } from 'fragmentarium/domain/media'
import 'fragmentarium/ui/images/MediaReferences.css'

function isResolvedMatch(reference: Reference, id: string): boolean {
  return (
    !reference.hasUnresolvedDocument &&
    reference.document.id !== '' &&
    (reference.id === id || reference.document.id === id)
  )
}

function citationFor(
  mediaReference: MediaReference,
  type: ReferenceType,
  fragmentReferences: readonly Reference[],
): Reference | undefined {
  const document = fragmentReferences.find((reference) =>
    isResolvedMatch(reference, mediaReference.id),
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
              <>
                <Citation reference={reference} />
                {mediaReference.notes && (
                  <span className="MediaViewer__reference-notes">
                    {' ['}
                    <InlineMarkdown source={mediaReference.notes} />
                    {']'}
                  </span>
                )}
              </>
            ) : (
              <UnresolvedReference reference={mediaReference} />
            )}
          </li>
        )
      })}
    </ul>
  )
}
