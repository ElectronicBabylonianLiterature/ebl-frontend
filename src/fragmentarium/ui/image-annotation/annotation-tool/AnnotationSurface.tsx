import React, { useLayoutEffect, useRef, useState } from 'react'
import Annotation, { RawAnnotation } from 'fragmentarium/domain/annotation'
import { FragmentAnnotationState } from 'fragmentarium/ui/image-annotation/annotation-tool/fragmentAnnotationStateTypes'
import Highlight from 'fragmentarium/ui/image-annotation/annotation-tool/Highlight'
import Content from 'fragmentarium/ui/image-annotation/annotation-tool/Content'

type Point = { x: number; y: number }

function relativePoint(event: React.MouseEvent<HTMLDivElement>): Point {
  const rect = event.currentTarget.getBoundingClientRect()
  const percent = (offset: number, size: number) =>
    Math.max(0, Math.min(100, (100 * offset) / size))
  return {
    x: percent(event.clientX - rect.left, rect.width),
    y: percent(event.clientY - rect.top, rect.height),
  }
}

function smallestAt(
  { x, y }: Point,
  annotations: readonly Annotation[],
): Annotation | undefined {
  let hit: Annotation | undefined
  let area = Infinity
  for (const annotation of annotations) {
    const box = annotation.geometry
    if (
      x >= box.x &&
      x <= box.x + box.width &&
      y >= box.y &&
      y <= box.y + box.height &&
      box.width * box.height < area
    ) {
      area = box.width * box.height
      hit = annotation
    }
  }
  return hit
}

function rectangle(start: Point, end: Point): RawAnnotation {
  return {
    selection: { mode: 'EDITING', anchorX: start.x, anchorY: start.y },
    geometry: {
      type: 'RECTANGLE',
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      width: Math.abs(start.x - end.x),
      height: Math.abs(start.y - end.y),
    },
  }
}

export default function AnnotationSurface({
  state,
  disabled,
}: {
  state: FragmentAnnotationState
  disabled: boolean
}): JSX.Element {
  const drawing = useRef<{
    start: Point
    id: number
    left: number
    top: number
  }>()
  const [box, setBox] = useState<RawAnnotation>()
  const [hover, setHover] = useState<Annotation>()
  const cancel = (): void => {
    drawing.current = undefined
    setBox(undefined)
  }
  useLayoutEffect(() => {
    if (disabled) {
      cancel()
      setHover(undefined)
    }
  }, [disabled])
  const visible = hover && state.annotations.includes(hover) ? hover : undefined
  const geometry = (box ?? state.annotation).geometry
  const move = (event: React.PointerEvent<HTMLDivElement>): void => {
    if (disabled || event.shiftKey) return cancel()
    const point = relativePoint(event)
    if (drawing.current) {
      if (event.pointerId === drawing.current.id)
        setBox(rectangle(drawing.current.start, point))
    } else setHover(smallestAt(point, state.annotations))
  }
  return (
    <div
      style={{ position: 'absolute', inset: 0 }}
      onPointerLeave={() => setHover(undefined)}
    >
      {state.annotations.map((annotation) => (
        <Highlight
          key={annotation.data.id}
          annotation={annotation}
          active={visible === annotation}
          isToggled={state.toggled === annotation}
        />
      ))}
      {geometry && (
        <div
          style={{
            position: 'absolute',
            left: `${geometry.x}%`,
            top: `${geometry.y}%`,
            width: `${geometry.width}%`,
            height: `${geometry.height}%`,
            outline: '1px dashed white',
          }}
        />
      )}
      <div
        data-testid="annotation__target"
        style={{
          position: 'absolute',
          inset: 0,
          touchAction: 'none',
          cursor: disabled ? 'grab' : 'crosshair',
        }}
        onPointerDown={(event) => {
          if (
            disabled ||
            event.shiftKey ||
            event.button !== 0 ||
            event.isPrimary === false
          )
            return cancel()
          const point = relativePoint(event)
          setHover(undefined)
          event.currentTarget.setPointerCapture?.(event.pointerId)
          drawing.current = {
            start: point,
            id: event.pointerId,
            left: event.clientX,
            top: event.clientY,
          }
        }}
        onPointerMove={move}
        onPointerCancel={cancel}
        onLostPointerCapture={cancel}
        onPointerUp={(event) => {
          const drag = drawing.current
          cancel()
          if (
            !drag ||
            disabled ||
            event.shiftKey ||
            event.pointerId !== drag.id
          )
            return
          const end = relativePoint(event)
          const hit = smallestAt(end, state.annotations)
          setHover(hit)
          const distance = Math.hypot(
            event.clientX - drag.left,
            event.clientY - drag.top,
          )
          if (
            distance === 0 ||
            (hit && event.pointerType === 'touch' && distance <= 5)
          ) {
            state.selectBox(hit?.data.id)
            return
          }
          const selection = rectangle(drag.start, end)
          if (selection.geometry?.width && selection.geometry.height) {
            state.onChange(selection)
            if (state.isAutomaticSelected) state.onClick(selection)
          }
        }}
      />
      {visible && (
        <Content
          annotation={visible}
          key={visible.data.id}
          displayCards={state.displayCards}
          setHovering={state.setHovering}
          onDelete={state.onDelete}
          disabled={disabled}
        />
      )}
    </div>
  )
}
