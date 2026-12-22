import { SumerianWord } from 'sumerian-dictionary/domain/SumerianWord'
import {
  ListNumber,
  Rendering,
  RenderingKind,
  SignCandidate,
  SignPosition,
} from 'sumerian-dictionary/domain/SumerianWordParts'

export type SignedRenderingKind = Extract<
  RenderingKind,
  'key' | 'variant' | 'base'
>

export interface SignRun {
  readonly gloss: boolean
  readonly positions: readonly SignPosition[]
}

export interface SpellingPiece {
  readonly text: string
  readonly gloss: boolean
}

export interface SandhiReading {
  readonly before: string
  readonly reading: string
  readonly after: string
}

const listNumberLabels: Record<ListNumber['list'], string> = {
  MZL: 'MesZL',
  LAK: 'LAK',
}

const listNumberWorks: Record<ListNumber['list'], string> = {
  MZL: 'Borger, Mesopotamisches Zeichenlexikon',
  LAK: 'Deimel, Liste der archaischen Keilschriftzeichen',
}

const languageTag = /(^|\s)%[a-z][a-z0-9-]*(?::|(?=\s|$))/g
const glossInSpelling = /(\{\+[^{}]*\})/
const leadingBracket = /^\(([^()]+)\)/
const trailingBracket = /\(([^()]+)\)$/

export function getSignedRenderings(
  renderings: readonly Rendering[],
  kind: SignedRenderingKind,
): readonly Rendering[] {
  return renderings.filter((rendering) => rendering.kind === kind)
}

export function hasEblSignPage(candidate: SignCandidate): boolean {
  return candidate.signList === 'ebl' && candidate.name !== ''
}

export function getListNumberLabel(listNumber: ListNumber): string {
  return `${listNumberLabels[listNumber.list]} ${listNumber.number}`
}

export function getListNumberWork(listNumber: ListNumber): string {
  return listNumberWorks[listNumber.list]
}

export function removeLanguageTags(spelling: string): string {
  return spelling
    .replace(languageTag, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

export function hasLanguageTags(spelling: string): boolean {
  return removeLanguageTags(spelling) !== spelling
}

export function splitGlossedSpelling(
  spelling: string,
): readonly SpellingPiece[] {
  return spelling
    .split(glossInSpelling)
    .filter(Boolean)
    .map((piece) =>
      glossInSpelling.test(piece)
        ? { text: piece.slice(2, -1), gloss: true }
        : { text: piece, gloss: false },
    )
}

export function groupGlossRuns(
  positions: readonly SignPosition[],
): readonly SignRun[] {
  return positions.reduce<SignRun[]>((runs, position) => {
    const last = runs[runs.length - 1]
    return last?.gloss && position.gloss
      ? [
          ...runs.slice(0, -1),
          { gloss: true, positions: [...last.positions, position] },
        ]
      : [...runs, { gloss: position.gloss, positions: [position] }]
  }, [])
}

function bracketedLetters(
  printed: string,
  bracket: RegExp,
  reading: string,
  matches: (letters: string) => boolean,
): string {
  const letters = printed.match(bracket)?.[1] ?? ''
  return letters.length < reading.length && matches(letters) ? letters : ''
}

export function getSandhiReading(position: SignPosition): SandhiReading {
  const { printed, reading } = position
  const before = bracketedLetters(printed, leadingBracket, reading, (letters) =>
    reading.startsWith(letters),
  )
  const after = bracketedLetters(printed, trailingBracket, reading, (letters) =>
    reading.endsWith(letters),
  )
  return {
    before,
    reading: reading.slice(before.length, reading.length - after.length),
    after,
  }
}

export function getEpsd2FiledWord(word: SumerianWord): string {
  const headword = word.sources.epsd2?.headword ?? ''
  return headword.split('[')[0] || word.citationForm
}
