import {
  UnrenderedToken,
  WordLink,
} from 'sumerian-dictionary/domain/SumerianWordParts'

export type MeaningDivision = '' | 'intransitive' | 'transitive'
export type AttestationEdition = 'etcsl' | 'attingerOnly' | 'uncatalogued'
export type SensePart = 'qualifier' | 'gloss' | 'context' | 'separator'
export type AttestationPart =
  | 'context'
  | 'work'
  | 'passage'
  | 'comment'
  | 'separator'

export interface HeadwordMark {
  readonly start: number
  readonly end: number
  readonly style: string
}

export interface NoteCall {
  readonly offset: number
  readonly number: number
}

export interface PartNoteCall<Part extends string> extends NoteCall {
  readonly part: Part
}

export interface PartMark<Part extends string> extends HeadwordMark {
  readonly part: Part
}

export interface CompoundSense {
  readonly number: number
  readonly qualifier: string
  readonly gloss: string
  readonly quoted: boolean
  readonly context: string
  readonly separator: string
  readonly english: string
  readonly noteCalls: readonly PartNoteCall<SensePart>[]
  readonly marks: readonly PartMark<SensePart>[]
}

export interface CompoundAttestation {
  readonly context: string
  readonly work: string
  readonly passage: string
  readonly comment: string
  readonly separator: string
  readonly edition: AttestationEdition
  readonly etcsl: string
  readonly compositionId: string
  readonly abbreviationId: string
  readonly noteCalls: readonly PartNoteCall<AttestationPart>[]
  readonly marks: readonly PartMark<AttestationPart>[]
}

export interface CompoundMeaningGroup {
  readonly senses: readonly CompoundSense[]
  readonly attestations: readonly CompoundAttestation[]
}

export interface CompoundMeaning {
  readonly division: MeaningDivision
  readonly label: string
  readonly groups: readonly CompoundMeaningGroup[]
  readonly noteCalls: readonly NoteCall[]
  readonly marks: readonly HeadwordMark[]
}

export interface CompoundRenderingPart {
  readonly text: string
  readonly cuneiform: readonly string[]
}

export interface CompoundRendering {
  readonly spelling: string
  readonly cuneiform: readonly string[]
  readonly complete: boolean
  readonly signLists: readonly string[]
  readonly unrendered: readonly UnrenderedToken[]
  readonly knownWrongCharacters: readonly string[]
  readonly parts: readonly CompoundRenderingPart[]
}

export interface CompoundLink extends WordLink {
  readonly meanings: readonly CompoundMeaning[]
  readonly rendering: CompoundRendering | null
}
