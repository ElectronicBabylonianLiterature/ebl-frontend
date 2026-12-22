import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import Annotation from 'fragmentarium/domain/annotation'
import AnnotationSurface from 'fragmentarium/ui/image-annotation/annotation-tool/AnnotationSurface'
import BoxControls from 'fragmentarium/ui/image-annotation/annotation-tool/BoxControls'
import Highlight from 'fragmentarium/ui/image-annotation/annotation-tool/Highlight'
import { setUp } from 'fragmentarium/ui/image-annotation/annotation-tool/useFragmentAnnotationState.testSupport'
import { annotations } from 'test-support/test-annotation'

function box(id: string, size: number): Annotation {
  return new Annotation(
    { type: 'RECTANGLE', x: 10, y: 10, width: size, height: size },
    { ...annotations[0].data, id, value: id },
  )
}

function setupSurface(pointerType = 'mouse') {
  const { result } = setUp([box('inner', 10), box('outer', 40)])
  const onChange = jest.fn()
  const onClick = jest.fn()
  render(
    <AnnotationSurface
      state={{
        ...result.current,
        displayCards: true,
        isAutomaticSelected: true,
        onChange,
        onClick,
      }}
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
  function pointer(
    type: string,
    pointerId: number,
    x: number,
    y: number,
    isPrimary = true,
  ): void {
    const event = new MouseEvent(type, {
      bubbles: true,
      clientX: x,
      clientY: y,
    })
    Object.defineProperties(event, {
      pointerId: { value: pointerId },
      pointerType: { value: pointerType },
      isPrimary: { value: isPrimary },
    })
    fireEvent(target, event)
  }
  return { target, pointer, onChange, onClick, result }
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

it.each(['mouse', 'touch', 'pen'])(
  'selects the pressed sign despite one pixel of %s jitter across its edge',
  (pointerType) => {
    const { pointer, result, onChange, onClick } = setupSurface(pointerType)
    pointer('pointerdown', 1, 100, 100)
    pointer('pointermove', 1, 101, 100)
    pointer('pointerup', 1, 101, 100)

    render(<BoxControls state={result.current} disabled={false} />)
    expect(
      screen.getByRole('combobox', { name: 'Select a sign box' }),
    ).toHaveValue('inner')
    expect(screen.getByTestId('content')).toHaveTextContent('inner')
    expect(onChange).not.toHaveBeenCalled()
    expect(onClick).not.toHaveBeenCalled()
  },
)

it('selects at five pixels and clears selection on an empty click', () => {
  const { pointer, result, onChange } = setupSurface()
  pointer('pointerdown', 1, 50, 100)
  pointer('pointerup', 1, 53, 104)
  expect(result.current.toggled?.data.id).toBe('inner')
  pointer('pointerdown', 1, 550, 650)
  pointer('pointerup', 1, 550, 650)
  expect(result.current.toggled).toBeNull()
  expect(onChange).not.toHaveBeenCalled()
})

it('draws beyond the five-pixel radius even when still inside a box', () => {
  const { pointer, result, onChange, onClick } = setupSurface()
  pointer('pointerdown', 1, 50, 100)
  pointer('pointerup', 1, 54, 104)
  expect(result.current.toggled).toBeNull()
  expect(onChange).toHaveBeenCalledTimes(1)
  expect(onClick).toHaveBeenCalledWith(onChange.mock.calls[0][0])
})

it('keeps small drags from empty space eligible for drawing', () => {
  const { pointer, result, onChange } = setupSurface('touch')
  pointer('pointerdown', 1, 401, 451)
  pointer('pointerup', 1, 398, 447)
  expect(result.current.toggled).toBeNull()
  expect(onChange).toHaveBeenCalledTimes(1)
})

it.each([
  [550, 740],
  [630, 650],
])('ignores a zero-area drag ending at %i, %i', (x, y) => {
  const { pointer, onChange, onClick, result } = setupSurface()
  pointer('pointerdown', 1, 50, 100)
  pointer('pointerup', 1, 50, 100)
  pointer('pointerdown', 1, 550, 650)
  pointer('pointerup', 1, x, y)
  expect(result.current.toggled?.data.id).toBe('inner')
  expect(onChange).not.toHaveBeenCalled()
  expect(onClick).not.toHaveBeenCalled()
})

it.each(['pointerup', 'pointercancel', 'lostpointercapture'])(
  'ignores a foreign %s without losing the active drag',
  (event) => {
    const { pointer, onChange } = setupSurface()
    pointer('pointerdown', 1, 550, 650)
    pointer(event, 2, 800, 900)
    expect(onChange).not.toHaveBeenCalled()
    pointer('pointerup', 1, 630, 740)
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({
        geometry: { type: 'RECTANGLE', x: 65, y: 70, width: 8, height: 9 },
      }),
    )
  },
)

it('cancels the first touch when another finger starts a pinch', () => {
  const { pointer, onChange, onClick } = setupSurface('touch')
  pointer('pointerdown', 1, 550, 650)
  pointer('pointerdown', 2, 800, 900, false)
  pointer('pointerup', 2, 830, 930, false)
  pointer('pointerup', 1, 510, 610)
  expect(onChange).not.toHaveBeenCalled()
  expect(onClick).not.toHaveBeenCalled()
})
