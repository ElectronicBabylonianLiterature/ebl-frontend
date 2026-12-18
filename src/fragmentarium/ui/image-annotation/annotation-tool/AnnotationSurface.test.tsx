import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import Annotation from 'fragmentarium/domain/annotation'
import AnnotationSurface from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSurface'
import Highlight from 'fragmentarium/ui/image-annotation/annotation-tool/Highlight'
import { setUp } from 'fragmentarium/ui/image-annotation/annotation-tool/useFragmentAnnotationState.testSupport'
import { annotations } from 'test-support/test-annotation'

function box(id: string, size: number): Annotation {
  return new Annotation(
    { type: 'RECTANGLE', x: 10, y: 10, width: size, height: size },
    { ...annotations[0].data, id, value: id },
  )
}

function setupSurface() {
  const { result } = setUp([box('inner', 10), box('outer', 40)])
  const onChange = jest.fn()
  render(
    <AnnotationSurface
      state={{ ...result.current, displayCards: true, onChange }}
      disabled={false}
    />,
  )
  const target = screen.getByTestId('annotation__target')
  jest.spyOn(target, 'getBoundingClientRect').mockReturnValue({
    left: -100,
    top: -50,
    width: 1000,
    height: 1000,
  } as DOMRect)
  function pointer(type: string, pointerId: number, x: number, y: number) {
    const event = new MouseEvent(type, {
      bubbles: true,
      clientX: x,
      clientY: y,
    })
    Object.defineProperty(event, 'pointerId', { value: pointerId })
    fireEvent(target, event)
  }
  return { target, pointer, onChange }
}

it('does not draw a sign label for an incomplete selection', () => {
  const { rerender } = render(
    <Highlight annotation={{}} active={false} isToggled={false} />,
  )
  expect(screen.queryByTestId('annotation__box')).not.toBeInTheDocument()
  rerender(
    <Highlight
      annotation={{ geometry: box('partial', 20).geometry }}
      active
      isToggled={false}
    />,
  )
  expect(screen.queryByTestId('annotation__box')).not.toBeInTheDocument()
})

it('targets the smallest overlapping sign and clears the card on exit', () => {
  const { target, pointer } = setupSurface()
  pointer('pointermove', 1, 50, 100)
  expect(screen.getByTestId('content')).toHaveTextContent('inner')
  pointer('pointermove', 1, 200, 250)
  expect(screen.getByTestId('content')).toHaveTextContent('outer')
  fireEvent.pointerLeave(target)
  expect(screen.queryByTestId('content')).not.toBeInTheDocument()
})

it('ignores a second pointer during a drag and cancels on lost capture', () => {
  const { pointer, onChange } = setupSurface()
  const selection = () =>
    screen.queryByText('', { selector: '[style*="dashed"]' })
  pointer('pointerdown', 1, 550, 650)
  pointer('pointermove', 2, 800, 900)
  expect(selection()).not.toBeInTheDocument()
  pointer('pointermove', 1, 630, 740)
  expect(selection()).toHaveStyle({
    width: '8%',
    height: '9%',
  })
  pointer('lostpointercapture', 1, 560, 660)
  expect(selection()).not.toBeInTheDocument()
  pointer('pointerup', 1, 760, 870)
  expect(onChange).not.toHaveBeenCalled()
})
