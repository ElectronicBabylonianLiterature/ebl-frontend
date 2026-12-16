import {
  normalizeMesZlNumber,
  normalizeQueryListNumber,
  normalizeSignListNumber,
} from 'signs/domain/mesZlNumber'

test.each([
  ["527'", '527′'],
  ['527’', '527′'],
  ['527ʹ', '527′'],
  ["146''", '146′′'],
  [' 579 ', '579'],
  ['214′', '214′'],
])('normalizes the MesZL number %p', (number, expected) => {
  expect(normalizeMesZlNumber(number)).toEqual(expected)
})

test('normalizes MesZL, LAK and ABZ numbers only', () => {
  expect(normalizeSignListNumber('MZL', "527'")).toEqual('527′')
  expect(normalizeSignListNumber('LAK', " 85' ")).toEqual('85′')
  expect(normalizeSignListNumber('ABZ', '367’')).toEqual('367′')
  expect(normalizeSignListNumber('SLLHA', "527'")).toEqual("527'")
})

test('normalizes a LAK number from a bookmark', () => {
  expect(
    normalizeQueryListNumber({ listsName: 'LAK', listsNumber: ' 036 ' }),
  ).toEqual({ listsName: 'LAK', listsNumber: '036' })
})

test('normalizes a MesZL number from an old bookmark', () => {
  expect(
    normalizeQueryListNumber({ listsName: 'MZL', listsNumber: "527'" }),
  ).toEqual({ listsName: 'MZL', listsNumber: '527′' })
})

test.each([
  [{ listsName: 'SLLHA', listsNumber: "527'" }],
  [{ listsName: 'MZL', listsNumber: 614 }],
  [{ value: 'še' }],
])('leaves other queries unchanged: %p', (query) => {
  expect(normalizeQueryListNumber(query)).toEqual(query)
})
