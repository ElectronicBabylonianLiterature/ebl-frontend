import {
  derivedWordId,
  findEndingPattern,
  findGagPattern,
  findGroupPattern,
  findWordPattern,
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

test('findGroupPattern looks the label up by group', () => {
  const patterns = [
    { group: 2, pattern: 'pars' },
    { group: 0, pattern: 'parist' },
  ]
  expect(findGroupPattern(patterns, 0)).toEqual(patterns[1])
  expect(findGroupPattern(patterns, 1)).toBeUndefined()
  expect(findGroupPattern(undefined, 0)).toBeUndefined()
})

test('derivedWordId joins lemma and homonym', () => {
  expect(derivedWordId({ lemma: ['aban', 'alādi'], homonym: 'I' })).toEqual(
    'aban alādi I',
  )
})

test('findWordPattern looks the label up by word', () => {
  const groupPattern = {
    group: 0,
    pattern: 'taprās',
    words: [{ wordId: 'tartāmū I', pattern: 'taptars' }],
  }
  expect(findWordPattern(groupPattern, 'tartāmū I')).toEqual(
    groupPattern.words[0],
  )
  expect(findWordPattern(groupPattern, 'tarāmu I')).toBeUndefined()
  expect(findWordPattern(undefined, 'tarāmu I')).toBeUndefined()
})
