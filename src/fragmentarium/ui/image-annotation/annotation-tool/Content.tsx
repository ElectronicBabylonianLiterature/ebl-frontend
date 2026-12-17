import React, { ReactElement, useEffect } from 'react'
import { Button, Card } from 'react-bootstrap'
import Annotation from 'fragmentarium/domain/annotation'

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

  const cardStyle = outdated ? 'warning' : 'light'
  const sign = data.signName ? data.signName : ''

  useEffect(() => {
    setHovering(annotation)
    function deleteOnKey(event: KeyboardEvent): void {
      if (
        event.key === 'Delete' &&
        !event.repeat &&
        !disabled &&
        !(
          event.target instanceof HTMLElement &&
          event.target.closest('input,textarea,select,[contenteditable]')
        )
      ) {
        event.preventDefault()
        void onDelete(annotation)
      }
    }

    document.addEventListener('keydown', deleteOnKey, false)
    return () => {
      document.removeEventListener('keydown', deleteOnKey, false)
      setHovering(null)
    }
  }, [annotation, setHovering, onDelete, disabled])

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
              disabled={disabled}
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
