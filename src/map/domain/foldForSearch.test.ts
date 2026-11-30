import foldForSearch from 'map/domain/foldForSearch'

test.each([
  ['Ḫīṭu', 'hitu'],
  ["še'u", 'seu'],
  ['šeʾu', 'seu'],
  ['Tell ʿAmarna', 'tell amarna'],
])('folds %p to %p', (value, expected) => {
  expect(foldForSearch(value)).toEqual(expected)
})
