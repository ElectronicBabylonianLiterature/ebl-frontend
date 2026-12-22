import React, { ReactElement, useEffect, useLayoutEffect } from 'react'
import { Button, Card } from 'react-bootstrap'
import Annotation from 'fragmentarium/domain/annotation'
import { useAnnotationShortcutsPaused } from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationKeyboardShortcuts'

export type ContentProps = {
  annotation: Annotation
  onDelete: (annotation: Annotation) => Promise<void>
  contentScale: number
  setHovering: (annotation: Annotation | null) => void
  displayCards: boolean
  disabled: boolean
}

export default function Content({
  setHovering,
  contentScale,
  annotation,
  onDelete,
  displayCards,
  disabled,
}: ContentProps): ReactElement {
  const { geometry, data, outdated } = annotation
  const paused = useAnnotationShortcutsPaused()

  const cardStyle = outdated ? 'warning' : 'light'
  const textStyle = outdated ? 'white' : undefined
  const sign = data.signName ? data.signName : ''

  useEffect(() => {
    setHovering(annotation)
    return () => setHovering(null)
  }, [annotation, setHovering])

  useLayoutEffect(() => {
    if (paused || disabled) return
    function deleteOnKeyPress(event: KeyboardEvent): void {
      if (event.code === 'Delete') {
        onDelete(annotation).then()
      }
    }

    document.addEventListener('keypress', deleteOnKeyPress)
    return () => document.removeEventListener('keypress', deleteOnKeyPress)
  }, [annotation, onDelete, disabled, paused])

  return (
    <div
      data-testid={'content'}
      key={data.id}
      style={{
        transform: `scale(${contentScale})`,
        transformOrigin: 'top left',
        position: 'absolute',
        left: `${geometry.x}%`,
        top: `${geometry.y + geometry.height}%`,
      }}
    >
      {displayCards && (
        <Card bg={cardStyle} text={textStyle}>
          <Card.Body className={'p-1'}>
            {data.value}
            {sign && `/ ${sign}`}
          </Card.Body>
          <Card.Footer className={'p-1'}>
            <Button
              size={'sm'}
              variant="danger"
              disabled={disabled || paused}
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
