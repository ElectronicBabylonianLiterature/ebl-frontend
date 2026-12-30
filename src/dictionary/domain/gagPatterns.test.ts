import {
  derivedWordId,
  findEndingPattern,
  findGagPattern,
  isAfformative,
} from 'dictionary/domain/gagPatterns'

test('findGagPattern gives the GAG paragraph and functions', () => {
  expect(findGagPattern('pars')).toEqual({
    reference: 'GAG § 55 b, no. 1 a',
    functions: expect.stringContaining('concrete nouns'),
  })
  expect(findGagPattern('unknown')).toBeUndefined()
})

test.each([
  ['ūt', '-ūt'],
  ['at', 'fem.'],
])('findEndingPattern of %s is the afformative %s', (ending, afformative) => {
  expect(findEndingPattern(ending)).toEqual(findGagPattern(afformative))
})

test.each([undefined, 'xyz'])('findEndingPattern of %p', (ending) => {
  expect(findEndingPattern(ending)).toBeUndefined()
})

test.each([
  ['-ūt', true],
  ['fem.', true],
  ['parras', false],
])('isAfformative %s', (name, expected) => {
  expect(isAfformative(name)).toBe(expected)
})

test('derivedWordId joins lemma and homonym', () => {
  expect(derivedWordId({ lemma: ['aban', 'alādi'], homonym: 'I' })).toEqual(
    'aban alādi I',
  )
})
