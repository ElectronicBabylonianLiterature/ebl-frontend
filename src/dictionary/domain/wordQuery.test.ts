import {
  compactWordQuery,
  defaultWordQuery,
  findQueryProblem,
  hasCriteria,
  PROPER_NOUN,
} from 'dictionary/domain/wordQuery'

const { pos, source, period } = defaultWordQuery

it('leaves out empty and default values', () => {
  expect(
    compactWordQuery({ word: ' ', meaning: 'king', pos: [...pos].reverse() }),
  ).toEqual({ meaning: 'king' })
  expect(compactWordQuery({ pos: [...pos, PROPER_NOUN] })).toEqual({
    pos: [...pos, PROPER_NOUN],
  })
})

it.each([
  [{}, false],
  [{ source: ['SAD'] }, false],
  [{ pos: [...pos, PROPER_NOUN] }, false],
  [{ pos: [PROPER_NOUN] }, true],
  [{ pos: ['N'] }, true],
  [{ period: ['Ebla', ...period] }, false],
  [{ period: ['Ebla'] }, true],
  [{ ending: '-' }, true],
  [{ vowelClass: ['a/a'] }, true],
])('knows if %p has criteria', (query, expected) => {
  expect(hasCriteria(query)).toBe(expected)
})

it.each([
  [{ word: 'a' }, null],
  [{ source: [], pos: [] }, 'Switch on at least one source.'],
  [{ source, pos, period: [] }, 'Switch on at least one period.'],
  [{ source, pos: [] }, 'Switch on at least one part of speech.'],
])('finds the problem of %p', (query, expected) => {
  expect(findQueryProblem(query)).toBe(expected)
})
