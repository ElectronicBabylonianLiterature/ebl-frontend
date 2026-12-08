import { measure } from 'map/domain/mapMeasurement'

it('rejects three points on a straight line in the map projection', () => {
  const result = measure(
    'area',
    [
      [43, 32],
      [43.5, 32.50138992654605],
      [44, 33],
    ],
    'metric',
  )
  expect(result.valueInBaseUnits).toBeNull()
  expect(result.label).toBe('These points do not enclose a measurable value.')
})

it('keeps straight continuation vertices in a valid area', () => {
  expect(
    measure(
      'area',
      [
        [43, 32],
        [44, 32],
        [45, 32],
        [45, 33],
      ],
      'metric',
    ).valueInBaseUnits,
  ).toBeGreaterThan(0)
})

it.each([
  [
    [
      [0, 0],
      [2, 2],
      [0, 2],
      [3, 0],
    ],
  ],
  [
    [
      [0, 0],
      [2, 0],
      [1, 0],
      [1, 1],
    ],
  ],
  [
    [
      [0, 0],
      [2, 0],
      [2, 0],
      [0, 2],
    ],
  ],
  [
    [
      [0, 0],
      [2, 0],
      [0, 0],
      [0, 2],
    ],
  ],
  [
    [
      [0, 0],
      [Infinity, 0],
      [1, 2],
    ],
  ],
  [
    [
      [0, 0],
      [1, 91],
      [1, 2],
    ],
  ],
])(
  'does not report a confident area for invalid user-drawn geometry %#',
  (positions) => {
    expect(measure('area', positions, 'metric').valueInBaseUnits).toBeNull()
  },
)

it('accepts a simple ring across the antimeridian after longitude unwrapping', () => {
  const area = measure(
    'area',
    [
      [179.9, 0],
      [-179.9, 0],
      [-179.9, 1],
      [179.9, 1],
    ],
    'metric',
  ).valueInBaseUnits
  expect(area).not.toBeNull()
  expect(area).toBeGreaterThan(0)
  expect(area).toBeLessThan(3_000_000_000)
})
