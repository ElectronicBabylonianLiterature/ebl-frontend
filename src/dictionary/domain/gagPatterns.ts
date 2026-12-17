import gagPatternTable from 'dictionary/domain/gagPatterns.json'
import { Derived, DerivedPattern, PatternLabel } from 'dictionary/domain/Word'

export interface GagPattern {
  readonly reference: string
  readonly functions: string
}

const patterns: Readonly<Record<string, GagPattern>> = gagPatternTable

const endingAfformatives: Readonly<Record<string, string>> = {
  t: 'fem.',
  at: 'fem.',
  āt: 'fem.',
  ūt: '-ūt',
  ānūt: '-ūt',
  ān: '-ān',
  ānīt: '-ān',
  ī: '-ī',
  īt: '-ī',
  iš: '-iš',
  āniš: '-iš',
  āy: '-āy',
}

export function findGagPattern(name: string): GagPattern | undefined {
  return patterns[name]
}

export function findEndingPattern(ending?: string): GagPattern | undefined {
  const afformative = ending ? endingAfformatives[ending] : undefined
  return afformative ? patterns[afformative] : undefined
}

export function isAfformative(name: string): boolean {
  return name.startsWith('-') || name.startsWith('fem')
}

export function findGroupPattern(
  derivedPatterns: readonly DerivedPattern[] | undefined,
  group: number,
): DerivedPattern | undefined {
  return derivedPatterns?.find((pattern) => pattern.group === group)
}

export function derivedWordId({
  lemma,
  homonym,
}: Pick<Derived, 'lemma' | 'homonym'>): string {
  return `${lemma.join(' ')} ${homonym}`
}

export function findWordPattern(
  derivedPattern: DerivedPattern | undefined,
  wordId: string,
): PatternLabel | undefined {
  return derivedPattern?.words?.find((label) => label.wordId === wordId)
}

export function findDerivedWordPattern(
  derived: readonly (readonly Derived[])[],
  derivedPatterns: readonly DerivedPattern[] | undefined,
  wordId: string,
): PatternLabel | undefined {
  const group = derived.findIndex((words) =>
    words.some((entry) => derivedWordId(entry) === wordId),
  )
  if (group === -1) {
    return undefined
  }
  const groupPattern = findGroupPattern(derivedPatterns, group)
  return derivedWordId(derived[group][0]) === wordId
    ? groupPattern
    : findWordPattern(groupPattern, wordId)
}
