import gagPatternTable from 'dictionary/domain/gagPatterns.json'
import { DerivedPattern } from 'dictionary/domain/Word'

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
