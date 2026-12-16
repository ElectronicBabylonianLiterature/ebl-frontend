import { wordFactory } from 'test-support/word-fixtures'
import compareWord from 'dictionary/domain/compareWord'

test.each([
  ['Abullu', 'abullu', -1],
  ['bba', 'aba', 1],
  ['abu', 'abu', 0],
  ['abu', 'abama', 1],
  ['šaniš', 'šan iš', -1],
  ['Aḫa-nirši', 'Ali-tillatī', -1],
  ['Ḫulālum', 'Hulālum', 0],
  ['Ḫamatil', 'Hamatil', 0],
  ['Aḫa-nūta', 'Aha-nūta', 0],
  ['Ayaḫamatil', 'Ayahamatil', 0],
  ['Ŋeškiŋti', 'ŋeškiŋti', 0],
  ['Ḥagigī', 'Hagigī', 0],
  ['Bēlãnum', 'Bēlanum', 0],
  ['Maškim-GI₆-lu-harran', 'Maškim-GI-lu-harran', 0],
  ['URU×IGI', 'URUIGI', 0],
  ['a\u0304', 'ā', 0],
  ['a', 'ā', -1],
  ['ṣ', 'š', -1],
  ['h\u032E', 'h', 0],
  ['[a]𒀭!', 'a', 0],
])('compares %s and %s', async (lemma, anotherLemma, expected) => {
  const word = wordFactory.build({ lemma: lemma.split(' ') })
  const anotherWord = { ...word, lemma: anotherLemma.split(' ') }
  const comparedWords = compareWord(word, anotherWord)
  expect(comparedWords).toBe(expected)
  const comparedWordsReversed = compareWord(anotherWord, word)
  if (expected !== 0) {
    expect(comparedWordsReversed).toBe(-expected)
  }
})

test.each([
  ['I', 'I', 0],
  ['V', 'V', 0],
  ['I', 'II', -1],
  ['II', 'III', -1],
  ['III', 'IV', -1],
  ['V', 'VI', -1],
  ['VI', 'VII', -1],
])('compares homonyms %s and %s', async (homonym, anotherHomonym, expected) => {
  const word = wordFactory.build({
    lemma: ['abullu'],
    homonym: homonym,
  })
  const anotherWord = { ...word, homonym: anotherHomonym }
  const comparedWords = compareWord(word, anotherWord)
  expect(comparedWords).toBe(expected)
  const comparedWordsReversed = compareWord(anotherWord, word)
  if (expected !== 0) {
    expect(comparedWordsReversed).toBe(-expected)
  }
})
