import { wordPosLabels } from 'dictionary/domain/Word'

test('wordPosLabels joins parts of speech and named-entity tags', () => {
  expect(wordPosLabels({ pos: ['N'], namedEntityTags: ['DN'] })).toEqual([
    'N',
    'DN',
  ])
})

test('wordPosLabels of a word without named-entity tags', () => {
  expect(wordPosLabels({ pos: ['V'] })).toEqual(['V'])
})
