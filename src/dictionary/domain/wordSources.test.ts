import {
  findWordSource,
  hasOrigin,
  sortSourceCodes,
  wordOrigins,
} from 'dictionary/domain/wordSources'

test.each([
  ['CDA', ['CDA']],
  [
    ['SAD', 'LAD'],
    ['SAD', 'LAD'],
  ],
  ['', ['']],
])('wordOrigins of %p', (origin, expected) => {
  expect(wordOrigins({ origin })).toEqual(expected)
})

test('wordOrigins of a missing origin', () => {
  expect(wordOrigins({} as { origin: string })).toEqual([])
})

test('hasOrigin compares whole codes', () => {
  expect(hasOrigin({ origin: 'CDA_ADDENDA' }, 'CDA')).toBe(false)
  expect(hasOrigin({ origin: ['CDA', 'SAD'] }, 'CDA')).toBe(true)
})

test('findWordSource of a known and an unknown code', () => {
  expect(findWordSource('AFO_REGISTER').abbreviation).toEqual('AfO')
  expect(findWordSource('INDEX').abbreviation).toEqual('Index')
  expect(findWordSource('STOL')).toEqual({
    code: 'STOL',
    abbreviation: 'STOL',
    title: 'STOL',
  })
})

test('sortSourceCodes puts unknown codes last', () => {
  expect(sortSourceCodes(['STOL', 'DAL', 'CDA', 'LAD'])).toEqual([
    'CDA',
    'LAD',
    'DAL',
    'STOL',
  ])
})
