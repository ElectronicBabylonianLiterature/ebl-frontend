import {
  readAnnotationSet,
  AnnotationSetDto,
} from 'fragmentarium/infrastructure/annotationSet'
import { annotationsDto } from 'test-support/test-annotation'

const binding = { fragmentNumber: 'K.1', mediaId: 'photo', revision: 'one' }
const valid = {
  ...binding,
  textRevision: 'a'.repeat(64),
  annotationRevision: 2,
  annotations: annotationsDto,
} as unknown as AnnotationSetDto
const [row] = valid.annotations

it.each([
  null,
  { ...valid, revision: 'other' },
  { ...valid, mediaId: 'other' },
  { ...valid, fragmentNumber: 'other' },
  { ...valid, annotationRevision: -1 },
  { ...valid, annotationRevision: '1' },
  { ...valid, textRevision: undefined },
  { ...valid, textRevision: 'invalid' },
  { ...valid, annotations: {} },
])('rejects invalid annotation sets %#', (dto) => {
  expect(() => readAnnotationSet(dto as AnnotationSetDto, binding)).toThrow(
    /does not match/,
  )
})

it.each(
  [
    [{}],
    [row, row],
    [{ ...row, data: { ...row.data, id: '' } }],
    [{ ...row, data: { ...row.data, path: null } }],
    [{ ...row, data: { ...row.data, signName: null } }],
    [{ ...row, data: { ...row.data, value: null } }],
    [{ ...row, data: { ...row.data, path: [] } }],
    [{ ...row, data: { ...row.data, path: [0.5] } }],
    [{ ...row, data: { ...row.data, path: [-1] } }],
    [{ ...row, data: { ...row.data, path: Array(17).fill(0) } }],
    [{ ...row, data: { ...row.data, type: 'other' } }],
    [{ ...row, geometry: { ...row.geometry, width: 0 } }],
    [{ ...row, geometry: { ...row.geometry, x: 100 } }],
    [{ ...row, geometry: { ...row.geometry, x: NaN } }],
    [{ ...row, geometry: { ...row.geometry, y: -1 } }],
  ].map((annotations) => ({ annotations })),
)('rejects malformed rows %#', ({ annotations }) => {
  expect(() =>
    readAnnotationSet({ ...valid, annotations } as AnnotationSetDto, binding),
  ).toThrow(/does not match/)
})

it('preserves detector boxes that end exactly at the last pixel', () => {
  const x = (2 / 11) * 100
  const width = (9 / 11) * 100
  const geometry = { x, y: x, width, height: width }
  const dto = { ...valid, annotations: [{ ...row, geometry }] }
  expect(readAnnotationSet(dto, binding).annotations[0].geometry).toMatchObject(
    geometry,
  )
})

it('requires the next version and the same text on save', () => {
  expect(() => readAnnotationSet(valid, binding, 4)).toThrow()
  const expected = { ...binding, textRevision: 'b'.repeat(64) }
  expect(() => readAnnotationSet(valid, expected, 2)).toThrow()
})
