import romans from 'romans'
import Word from 'dictionary/domain/Word'
import alphabet from 'dictionary/domain/alphabet.json'
import { compareCleanedAkkadianString } from 'dictionary/domain/compareAkkadianStrings'

function lemmaSortKey(word: Word): string {
  const lemma = word.lemma.join(' ').normalize('NFC').replace(/Ŋ/g, 'ŋ')
  return Array.from(lemma, (letter) =>
    alphabet.includes(letter) ? letter : letter.normalize('NFD'),
  ).join('')
}

export default function compareWord(first: Word, second: Word): number {
  const lemmaResult = compareCleanedAkkadianString(
    lemmaSortKey(first),
    lemmaSortKey(second),
  )
  const homonymResult =
    romans.deromanize(first.homonym) - romans.deromanize(second.homonym)
  return lemmaResult || homonymResult
}
