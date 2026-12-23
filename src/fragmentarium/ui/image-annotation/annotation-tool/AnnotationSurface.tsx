import React, { useLayoutEffect, useRef, useState } from 'react'
import Annotation, { RawAnnotation } from 'fragmentarium/domain/annotation'
import { FragmentAnnotationState } from 'fragmentarium/ui/image-annotation/annotation-tool/fragmentAnnotationStateTypes'
import Highlight from 'fragmentarium/ui/image-annotation/annotation-tool/Highlight'
import Content from 'fragmentarium/ui/image-annotation/annotation-tool/Content'

type Point = { x: number; y: number }
type Drag = { start: Point; id: number; left: number; top: number }
type Pointer = React.PointerEvent<HTMLDivElement>
const selectionTolerancePixels = 5

function relativePoint(event: React.MouseEvent<HTMLDivElement>): Point {
  const rect = event.currentTarget.getBoundingClientRect()
  const percent = (offset: number, size: number): number =>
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
    const insideX = x >= box.x && x <= box.x + box.width
    const insideY = y >= box.y && y <= box.y + box.height
    if (insideX && insideY && box.width * box.height < area) {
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

function canDraw(event: Pointer): boolean {
  return !event.shiftKey && event.button === 0 && event.isPrimary !== false
}

function finishDrag(
  event: Pointer,
  drag: Drag,
  state: FragmentAnnotationState,
  setHover: (hit?: Annotation) => void,
): void {
  const end = relativePoint(event)
  const distance = Math.hypot(
    event.clientX - drag.left,
    event.clientY - drag.top,
  )
  if (distance <= selectionTolerancePixels) {
    const pressed = smallestAt(drag.start, state.annotations)
    if (pressed || distance === 0) {
      setHover(pressed)
      state.selectBox(pressed?.data.id)
      return
    }
  }
  setHover(smallestAt(end, state.annotations))
  const selection = rectangle(drag.start, end)
  if (selection.geometry?.width && selection.geometry.height) {
    state.onChange(selection)
    if (state.isAutomaticSelected) state.onClick(selection)
  }
}

interface DrawingState {
  disabled: boolean
  drawing: React.MutableRefObject<Drag | undefined>
  setHover: (hit?: Annotation) => void
  cancel: () => void
  state: FragmentAnnotationState
  setBox: (box: RawAnnotation) => void
}

function move(
  event: Pointer,
  { disabled, drawing, setHover, cancel, state, setBox }: DrawingState,
): void {
  if (drawing.current && event.pointerId !== drawing.current.id) return
  if (disabled || event.shiftKey) return cancel()
  const point = relativePoint(event)
  if (drawing.current) {
    setBox(rectangle(drawing.current.start, point))
  } else setHover(smallestAt(point, state.annotations))
}

function useDrawing(state: FragmentAnnotationState, disabled: boolean) {
  const drawing = useRef<Drag>()
  const [box, setBox] = useState<RawAnnotation>()
  const [hover, setHover] = useState<Annotation>()
  const cancel = (): void => {
    drawing.current = undefined
    setBox(undefined)
  }
  const cancelPointer = (event: Pointer): void => {
    if (event.pointerId === drawing.current?.id) cancel()
  }
  useLayoutEffect(() => {
    if (disabled) {
      cancel()
      setHover(undefined)
    }
  }, [disabled])
  const visible = hover && state.annotations.includes(hover) ? hover : undefined
  const drawingState = { disabled, drawing, setHover, cancel, state, setBox }
  return {
    box,
    visible,
    leave: () => setHover(undefined),
    handlers: {
      onPointerDown(event: Pointer): void {
        if (disabled || !canDraw(event)) return cancel()
        const point = relativePoint(event)
        setHover(undefined)
        event.currentTarget.setPointerCapture?.(event.pointerId)
        drawing.current = {
          start: point,
          id: event.pointerId,
          left: event.clientX,
          top: event.clientY,
        }
      },
      onPointerMove: (event: Pointer): void => move(event, drawingState),
      onPointerCancel: cancelPointer,
      onLostPointerCapture: cancelPointer,
      onPointerUp(event: Pointer): void {
        const drag = drawing.current
        if (!drag || event.pointerId !== drag.id) return
        cancel()
        if (disabled || event.shiftKey) return
        finishDrag(event, drag, state, setHover)
      },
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
  const { box, visible, leave, handlers } = useDrawing(state, disabled)
  const geometry = (box ?? state.annotation).geometry
  return (
    <div style={{ position: 'absolute', inset: 0 }} onPointerLeave={leave}>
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
        {...handlers}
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
