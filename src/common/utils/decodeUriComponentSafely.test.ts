import {
  decodeRouteParameter,
  decodeUriComponentSafely,
} from 'common/utils/decodeUriComponentSafely'

test.each([
  ['sux-004613', 'sux-004613'],
  ['%7Bma%E2%82%82%7Dmaru', '{ma₂}maru'],
  ['%E0%A4%A', '%E0%A4%A'],
])('decodes %s as %s', (value, expected) => {
  expect(decodeUriComponentSafely(value)).toBe(expected)
})

test.each([
  ['Enlil%2C%20Ellil', 'Enlil, Ellil'],
  ['%E0%A4%A', '%E0%A4%A'],
  [undefined, ''],
])('decodes the route parameter %s as %s', (parameter, expected) => {
  expect(decodeRouteParameter(parameter)).toBe(expected)
})
