import { WordLink } from 'sumerian-dictionary/domain/SumerianWordParts'

export interface CompoundSense {
  readonly number: number
  readonly qualifier: string
  readonly gloss: string
  readonly english: string
  readonly context: string
}

export interface CompoundMeaningGroup {
  readonly senses: readonly CompoundSense[]
}

export interface CompoundMeaning {
  readonly division: string
  readonly label: string
  readonly groups: readonly CompoundMeaningGroup[]
}

export interface CompoundRenderingPart {
  readonly text: string
  readonly cuneiform: readonly string[]
}

export interface CompoundLink extends WordLink {
  readonly meanings: readonly CompoundMeaning[]
  readonly renderingParts: readonly CompoundRenderingPart[]
}
