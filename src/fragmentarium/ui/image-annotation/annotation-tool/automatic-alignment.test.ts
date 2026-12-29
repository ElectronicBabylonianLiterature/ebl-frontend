import { replaceAnnotation } from 'fragmentarium/ui/image-annotation/annotation-tool/annotationSelection'
import {
  annotations,
  tokens,
} from 'fragmentarium/ui/image-annotation/annotation-tool/automaticAlignment.testSupport'
import Annotation, {
  AnnotationTokenType,
} from 'fragmentarium/domain/annotation'
import automaticAlignment from 'fragmentarium/ui/image-annotation/annotation-tool/automatic-alignment'

it('automaticAlignment', () => {
  const expected = [
    new Annotation(
      { type: 'RECTANGLE', x: 0, y: 0, width: 1, height: 1 },
      {
        id: '1',
        value: 'one-one',
        type: AnnotationTokenType.HasSign,
        signName: '',
        path: [1],
      },
    ),
    new Annotation(
      { type: 'RECTANGLE', x: 1, y: 0, width: 1, height: 1 },
      {
        id: '2',
        value: 'one-two',
        type: AnnotationTokenType.HasSign,
        signName: '',
        path: [2],
      },
    ),
    new Annotation(
      { type: 'RECTANGLE', x: 0, y: 2, width: 1, height: 1 },
      {
        id: '3',
        value: 'two-one',
        type: AnnotationTokenType.HasSign,
        signName: 'testname-2-1',
        path: [4],
      },
    ),
    new Annotation(
      { type: 'RECTANGLE', x: 1, y: 2, width: 1, height: 1 },
      {
        id: '4',
        value: 'two-three',
        type: AnnotationTokenType.HasSign,
        signName: 'testname-2-3',
        path: [5],
      },
    ),
    new Annotation(
      { type: 'RECTANGLE', x: 2, y: 2, width: 5, height: 5 },
      {
        id: '5',
        value: 'two-four',
        type: AnnotationTokenType.HasSign,
        signName: 'testname-2-4',
        path: [6],
      },
    ),
    new Annotation(
      { type: 'RECTANGLE', x: 3, y: 2, width: 1, height: 1 },
      {
        id: '6',
        value: 'two-five',
        type: AnnotationTokenType.HasSign,
        signName: 'testname-2-5',
        path: [7],
      },
    ),
  ]
  const selection = new Annotation(
    { type: 'RECTANGLE', x: 1, y: 2, width: 1, height: 1 },
    {
      id: '4',
      value: 'two-three',
      type: AnnotationTokenType.HasSign,
      signName: 'testname-2-3',
      path: [5],
    },
  )
  expect(automaticAlignment(tokens, selection, annotations)).toStrictEqual(
    expected,
  )
})

it('assigns readings left to right after a manual edit, preserving list order', () => {
  const [anchor, middle, right] = annotations.slice(3)
  const shuffled = [right, anchor, middle]
  const edited = replaceAnnotation(shuffled, anchor, anchor.data)
  expect(edited.annotations.map((a) => a.data.id)).toEqual(['6', '4', '5'])
  const aligned = automaticAlignment(
    tokens,
    edited.annotation,
    edited.annotations,
  )
  expect(aligned.map((a) => [a.data.id, a.data.value])).toEqual([
    ['6', 'two-five'],
    ['4', 'two-three'],
    ['5', 'two-four'],
  ])
})

it('orders equal x positions by y then ID and preserves the anchor', () => {
  const anchor = annotations[2]
  const neighbour = (id: string, y: number): Annotation =>
    new Annotation(
      { ...anchor.geometry, x: 2, y },
      { ...annotations[4].data, id, path: [] },
    )
  const boxes = [
    neighbour('a', 2.25),
    neighbour('z', 2),
    anchor,
    neighbour('m', 2),
  ]
  const aligned = automaticAlignment(tokens, anchor, boxes)

  expect(aligned[2]).toBe(anchor)
  expect(aligned.map(({ data }) => [data.id, data.path])).toEqual([
    ['a', [7]],
    ['z', [6]],
    ['3', [4]],
    ['m', [5]],
  ])
})

it('clears the previous sign name when the next reading has no sign', () => {
  const [anchor, adjacent] = annotations
  const stale = new Annotation(adjacent.geometry, annotations[3].data)
  const aligned = automaticAlignment(tokens, anchor, [anchor, stale])

  expect(aligned[1].data).toEqual({ ...adjacent.data, id: stale.data.id })
})

it('keeps the explicit edit when another row already uses a proposed reading', () => {
  const [, , , anchor, middle, right] = annotations
  const otherRow = new Annotation(annotations[0].geometry, {
    ...anchor.data,
    id: 'outside',
    path: [7],
    value: 'two-five',
  })
  const boxes = [otherRow, anchor, middle, right]
  expect(automaticAlignment(tokens, anchor, boxes)).toBe(boxes)
})

it('allows readings to move between boxes being realigned', () => {
  const [, , , anchor, middle, right] = annotations
  const shifted = new Annotation(right.geometry, {
    ...right.data,
    path: [6],
    value: 'two-four',
  })
  expect(
    automaticAlignment(tokens, anchor, [anchor, middle, shifted]).map(
      (box) => box.data.path,
    ),
  ).toEqual([[5], [6], [7]])
})
