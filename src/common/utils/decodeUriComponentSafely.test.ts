import { decodeUriComponentSafely } from 'common/utils/decodeUriComponentSafely'

test.each([
  ['sux-004613', 'sux-004613'],
  ['%7Bma%E2%82%82%7Dmaru', '{ma₂}maru'],
  ['%E0%A4%A', '%E0%A4%A'],
])('decodes %s as %s', (value, expected) => {
  expect(decodeUriComponentSafely(value)).toBe(expected)
})
