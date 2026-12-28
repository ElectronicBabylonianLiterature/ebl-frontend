import Word from 'dictionary/domain/Word'

export interface WordSource {
  readonly code: string
  readonly abbreviation: string
  readonly title: string
}

export const wordSources: readonly WordSource[] = [
  {
    code: 'CDA',
    abbreviation: 'CDA',
    title: 'A Concise Dictionary of Akkadian',
  },
  {
    code: 'CDA_ADDENDA',
    abbreviation: 'CDA Add.',
    title: 'CDA addenda and corrigenda',
  },
  { code: 'LAD', abbreviation: 'LAD', title: 'Leipzig Akkadian Dictionary' },
  {
    code: 'SAD',
    abbreviation: 'SAD',
    title: 'Supplement to the Akkadian Dictionaries',
  },
  { code: 'DAL', abbreviation: 'DAL', title: 'Digital Akkadian Lexicon' },
  {
    code: 'AFO_REGISTER',
    abbreviation: 'AfO',
    title: 'AfO Register (Akkadische Glossare und Indizes)',
  },
  {
    code: 'INDEX',
    abbreviation: 'Index',
    title: 'Akkadian Lexicographical Index',
  },
  { code: 'EBL', abbreviation: 'eBL', title: 'electronic Babylonian Library' },
]

export function findWordSource(code: string): WordSource {
  return (
    wordSources.find((source) => source.code === code) ?? {
      code,
      abbreviation: code,
      title: code,
    }
  )
}

export function sortSourceCodes(codes: readonly string[]): string[] {
  const position = (code: string): number => {
    const index = wordSources.findIndex((source) => source.code === code)
    return index === -1 ? wordSources.length : index
  }
  return [...codes].sort((first, second) => position(first) - position(second))
}

export function wordOrigins(word: Pick<Word, 'origin'>): string[] {
  const origin = word.origin ?? []
  return typeof origin === 'string' ? [origin] : [...origin]
}

export function hasOrigin(word: Pick<Word, 'origin'>, code: string): boolean {
  return wordOrigins(word).includes(code)
}
