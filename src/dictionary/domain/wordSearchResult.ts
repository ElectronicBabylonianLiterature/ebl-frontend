import Word, { AttestedIn, Derived, PatternLabel } from 'dictionary/domain/Word'

export interface WordSummary extends Pick<
  Word,
  '_id' | 'lemma' | 'homonym' | 'attested' | 'guideWord' | 'pos'
> {
  readonly namedEntityTags?: readonly string[]
  readonly nominalPattern?: PatternLabel
  readonly attestedIn?: AttestedIn
  readonly isGhostWord?: boolean
  readonly forms: readonly {
    readonly lemma: readonly string[]
    readonly attested: boolean
  }[]
  readonly derivedFrom?: Derived | null
  readonly derived: readonly (readonly Derived[])[]
  readonly sources: readonly string[]
  readonly referenceCount: number
  readonly definition: {
    readonly source: string
    readonly text: string
  } | null
}

export interface WordSearchResult {
  readonly items: readonly WordSummary[]
  readonly total: number
  readonly properNouns: number
  readonly onlyFromEbla?: number
}

export interface PatternCount {
  readonly value: string
  readonly count: number
}

export interface NominalPatterns {
  readonly patterns: readonly PatternCount[]
  readonly endings: readonly PatternCount[]
}
