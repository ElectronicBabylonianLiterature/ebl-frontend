import Label from 'transliteration/domain/Label'
import { AnyWord } from 'transliteration/domain/token'
import DictionaryWord from 'dictionary/domain/Word'
import compareWord from 'dictionary/domain/compareWord'

export interface GlossaryToken {
  readonly label: Label
  readonly value: string
  readonly word: AnyWord
  readonly uniqueLemma: string
  readonly dictionaryWord: DictionaryWord | null
}

export type GlossaryEntry = readonly [string, readonly GlossaryToken[]]
export type GlossaryData = readonly GlossaryEntry[]

export function compareGlossaryEntries(
  [firstId, firstTokens]: GlossaryEntry,
  [secondId, secondTokens]: GlossaryEntry,
): number {
  const firstWord = firstTokens[0]?.dictionaryWord
  const secondWord = secondTokens[0]?.dictionaryWord
  if (firstWord && secondWord) {
    return compareWord(firstWord, secondWord)
  }
  if (firstWord) return -1
  if (secondWord) return 1
  return firstId.localeCompare(secondId)
}
