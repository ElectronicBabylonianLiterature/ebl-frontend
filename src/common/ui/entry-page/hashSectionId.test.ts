import { hashSectionId } from 'common/ui/entry-page/useEntryPageNavigation'

test.each([
  ['', null],
  ['#', null],
  ['#sign-meszl', 'sign-meszl'],
  ['#%C5%A0E', 'ŠE'],
  ['#broken%E0%A4%A', 'broken%E0%A4%A'],
  ['#100%', '100%'],
])('reads the section id from %p', (hash, expected) => {
  expect(hashSectionId(hash)).toEqual(expected)
})
