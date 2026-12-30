import { ReferenceDto } from 'bibliography/domain/referenceDto'

export interface OraccWord {
  readonly lemma: string
  readonly guideWord: string
}

export interface AkkadischeGlossareUndIndex {
  readonly mainWord: string
  readonly note: string
  readonly reference: string
  readonly AfO: string
  readonly agiID: string
  readonly isInIndex?: boolean
}

export interface SedEntry {
  readonly url: string
  readonly level?: string
  readonly form?: string
  readonly reconstructionUrl?: string
}

export interface Attestation {
  readonly name: string
  readonly sources: readonly string[]
}

export interface AttestedIn {
  readonly periods: readonly Attestation[]
  readonly places: readonly Attestation[]
}

export interface Form {
  readonly attested: boolean
  readonly lemma: readonly string[]
  readonly notes: readonly string[]
  readonly origin?: readonly string[]
  readonly isGhostWord?: boolean
}

export interface DalConcordance {
  readonly AHw?: string | null
  readonly CDA?: string | null
  readonly CAD?: string | null
  readonly SAD?: string | null
  readonly eSAD?: string | null
}

export interface DalRecord {
  readonly id: string
  readonly lemma: string
  readonly translation: string
  readonly pos?: string | null
  readonly references?: DalConcordance | null
  readonly bibliography?: string | null
  readonly discussion?: string | null
  readonly lastEdited?: string | readonly string[] | null
  readonly version?: string | number | null
}

export interface PatternLabel {
  readonly pattern: string
  readonly ending?: string
  readonly checked?: boolean
  readonly uncertain?: boolean
}

export interface WordCreation {
  readonly source: string
  readonly note?: string
}

export interface ArchibabLink {
  readonly lemma: string
  readonly meaning: string
}

export interface OraccLink {
  readonly id: string
  readonly citationForm: string
  readonly guideWord: string
}

export interface LadEntry {
  readonly id: string
  readonly lemma: string
  readonly meaning: string
}

export interface CorpusLinks {
  readonly dapca?: boolean
  readonly archibab?: readonly ArchibabLink[]
  readonly oracc?: readonly OraccLink[]
}

export interface Vowels {
  readonly value: readonly string[]
  readonly notes: readonly string[]
}

export interface Entry {
  readonly meaning: string
  readonly vowels: readonly Vowels[]
}

export interface AmplifiedMeaning extends Entry {
  readonly key: string
  readonly entries: readonly Entry[]
}

export interface Derived {
  readonly lemma: readonly string[]
  readonly homonym: string
  readonly notes: readonly string[]
  readonly isNew?: boolean
}

export interface Logogram {
  readonly logogram: readonly string[]
  readonly notes: readonly string[]
}

export default interface Word {
  readonly _id: string
  readonly attested: boolean
  readonly lemma: readonly string[]
  readonly legacyLemma: string
  readonly spellingRevision?: number
  readonly homonym: string
  readonly meaning: string
  readonly pos: readonly string[]
  readonly namedEntityTags?: readonly string[]
  readonly forms: readonly Form[]
  readonly amplifiedMeanings: readonly AmplifiedMeaning[]
  readonly logograms: readonly Logogram[]
  readonly derived: readonly Derived[][]
  readonly derivedFrom: Derived
  readonly source?: string
  readonly roots?: readonly string[]
  readonly guideWord: string
  readonly arabicGuideWord: string
  readonly cdaAddenda?: string
  readonly supplementsAkkadianDictionaries?: string
  readonly origin: string | readonly string[]
  readonly oraccWords: readonly OraccWord[]
  readonly akkadischeGlossareUndIndices?: readonly AkkadischeGlossareUndIndex[]
  readonly references?: readonly ReferenceDto[]
  readonly lad?: readonly LadEntry[]
  readonly dal?: readonly DalRecord[]
  readonly sadLabel?: string
  readonly isGhostWord?: boolean
  readonly nominalPattern?: PatternLabel
  readonly createdFrom?: WordCreation
  readonly corpusLinks?: CorpusLinks
  readonly sed?: readonly SedEntry[]
  readonly attestedIn?: AttestedIn
}

export function wordPosLabels(
  word: Pick<Word, 'pos' | 'namedEntityTags'>,
): readonly string[] {
  return [...word.pos, ...(word.namedEntityTags ?? [])]
}
