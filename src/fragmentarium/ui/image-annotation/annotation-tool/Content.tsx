import React, { ReactElement, useEffect } from 'react'
import { Button, Card } from 'react-bootstrap'
import Annotation from 'fragmentarium/domain/annotation'
import useAnnotationAccess from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationAccess'

export type ContentProps = {
  annotation: Annotation
  onDelete: (annotation: Annotation) => Promise<void>
  setHovering: (annotation: Annotation | null) => void
  displayCards: boolean
  disabled: boolean
}

export default function Content({
  setHovering,
  annotation,
  onDelete,
  displayCards,
  disabled,
}: ContentProps): ReactElement {
  const { geometry, data, outdated } = annotation
  const authorized = useAnnotationAccess()
  const canDelete = authorized && !disabled && displayCards

  const cardStyle = outdated ? 'warning' : 'light'
  const sign = data.signName ? data.signName : ''

  useEffect(() => {
    setHovering(annotation)
    return () => setHovering(null)
  }, [annotation, setHovering])

  return (
    <div
      data-testid={'content'}
      key={data.id}
      style={{
        transform: 'scale(var(--annotation-scale, 1))',
        transformOrigin: 'top left',
        position: 'absolute',
        left: `${geometry.x}%`,
        top: `${geometry.y + geometry.height}%`,
      }}
    >
      {displayCards && (
        <Card bg={cardStyle} text="dark">
          <Card.Body className={'p-1'}>
            {data.value}
            {sign && `/ ${sign}`}
          </Card.Body>
          <Card.Footer className={'p-1'}>
            <Button
              size={'sm'}
              variant="danger"
              disabled={!canDelete}
              onKeyDown={(event) => {
                if (
                  canDelete &&
                  event.key === 'Delete' &&
                  !event.repeat &&
                  event.currentTarget === document.activeElement
                ) {
                  event.preventDefault()
                  void onDelete(annotation)
                }
              }}
              onClick={() => onDelete(annotation)}
            >
              Delete
            </Button>
          </Card.Footer>
        </Card>
      )}
    </div>
  )
}
