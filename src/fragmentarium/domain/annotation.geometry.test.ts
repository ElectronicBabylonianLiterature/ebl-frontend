import { isBoundingBoxLargeEnough } from 'fragmentarium/domain/annotation'

it('isBoundingBoxLargeEnough', () => {
  const geometryTooSmallToKeep = {
    x: 0,
    y: 0,
    height: 0,
    width: 0,
    type: 'RECTANGLE',
  }
  const geometryLargeEnough = {
    x: 0,
    y: 0,
    height: 0.35,
    width: 0.35,
    type: 'RECTANGLE',
  }
  expect(isBoundingBoxLargeEnough(geometryTooSmallToKeep)).toBe(false)
  expect(isBoundingBoxLargeEnough(geometryLargeEnough)).toBe(true)
})
