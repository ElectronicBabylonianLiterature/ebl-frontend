import React from 'react'
import { RawAnnotation } from 'fragmentarium/domain/annotation'

interface Props {
  annotation: RawAnnotation
  active: boolean
  isToggled: boolean
}
export default function Highlight({
  annotation,
  active,
  isToggled,
}: Props): JSX.Element | null {
  if (annotation.geometry && annotation.data) {
    return (
      <div
        data-testid="annotation__box"
        key={annotation.data.id}
        style={{
          position: 'absolute',
          left: `${annotation.geometry.x}%`,
          top: `${annotation.geometry.y}%`,
          height: `${annotation.geometry.height}%`,
          width: `${annotation.geometry.width}%`,
          boxShadow: active
            ? '0 0 20px 20px rgba(255, 255, 255, 0.3) inset'
            : undefined,
          background: isToggled ? 'rgba(0,0,0,0.3)' : undefined,
          outline: isToggled ? 'dashed 2px white' : 'solid 1px aliceblue',
          padding: 0,
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: '-1px',
            left: '-1px',
            margin: 0,
            padding: 0,
            background: 'whitesmoke',
            opacity: 0.5,
            fontSize: '.8em',
            transformOrigin: 'top left',
            transform: 'scale(var(--annotation-scale, 1))',
          }}
        >
          {annotation.data.value}
        </span>
      </div>
    )
  } else {
    return null
  }
}
