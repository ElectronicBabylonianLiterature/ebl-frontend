import {
  ListNumber,
  SignCandidate,
  SignPosition,
  SignPositionKind,
  UnrenderedReason,
} from 'sumerian-dictionary/domain/SumerianWordParts'
import {
  getListNumberWork,
  getSandhiReading,
} from 'sumerian-dictionary/domain/sumerianSigns'

export const knownWrongCharacterWarning =
  'eBL stores this character; it is known to be wrong'

export interface NotASignLabel {
  readonly label: string
  readonly title: string
}

export const glossTitle =
  'A gloss: signs written small beside the word to say how it is pronounced. Each is a sign on the tablet.'

export const notASignLabels: Record<
  Exclude<SignPositionKind, 'sign'>,
  NotASignLabel
> = {
  grammar: {
    label: 'not a sign',
    title:
      'A consonant Attinger writes for the word’s ending: grammar, not a sign on the tablet.',
  },
  unread: { label: 'unread', title: 'A sign the spelling leaves unread.' },
  gap: { label: 'gap', title: 'A gap in the spelling: no sign to show.' },
  unresolved: {
    label: 'not in a sign list',
    title: 'No sign list resolves this reading.',
  },
  gloss: { label: 'not a sign', title: 'Written in Latin, not a sign.' },
}

export const unrenderedTitles: Record<UnrenderedReason, string> = {
  unread: notASignLabels.unread.title,
  unresolved: notASignLabels.unresolved.title,
  gap: notASignLabels.gap.title,
  noCharacter: 'Not a sign: written in Latin.',
}

export function getKnownWrongCharacterText(
  characters: readonly string[],
): string {
  return `${knownWrongCharacterWarning}: ${characters.join(' ')}`
}

function signListText(candidate: SignCandidate): string {
  return candidate.signList === 'ogsl'
    ? 'the Oracc Global Sign List (eBL does not carry this reading)'
    : 'the eBL sign list'
}

function sandhiNotes(position: SignPosition): readonly string[] {
  const { before, after } = getSandhiReading(position)
  const note = (letters: string, side: string): string =>
    `the tablet writes the whole sign; Attinger brackets “${letters}”, the sound of the word ${side} it`
  return [
    ...(before ? [note(before, 'before')] : []),
    ...(after ? [note(after, 'after')] : []),
  ]
}

function characterNotes(candidate: SignCandidate): readonly string[] {
  if (candidate.knownWrongCharacter) {
    return [knownWrongCharacterWarning]
  }
  return candidate.characterList === 'ogsl' ? ['character from OGSL'] : []
}

function getSignChipNotes(
  position: SignPosition,
  candidate: SignCandidate,
): readonly string[] {
  return [
    ...sandhiNotes(position),
    ...(position.optional
      ? [
          `a sign some witnesses write (printed ${position.printed || 'in brackets'})`,
        ]
      : []),
    ...(candidate.formOf.length > 0
      ? [`form of ${candidate.formOf.join(', ')}`]
      : []),
    ...characterNotes(candidate),
    ...(position.gloss
      ? ['written small, as a gloss: it says how the word is pronounced']
      : []),
  ]
}

export function getNumberGlyphTitle(listNumber: ListNumber): string {
  return `eBL gives this sign no character; its number in ${getListNumberWork(listNumber)}`
}

function getSignChipName(candidate: SignCandidate): string {
  return `${candidate.name} in ${signListText(candidate)}`
}

export function getSignChipTitle(
  position: SignPosition,
  candidate: SignCandidate,
): string {
  return [
    getSignChipName(candidate),
    ...getSignChipNotes(position, candidate),
  ].join('; ')
}

export function getSignChipExplanation(
  position: SignPosition,
  candidate: SignCandidate,
): string | null {
  const notes = [
    ...getSignChipNotes(position, candidate),
    ...(!candidate.utf8 && candidate.listNumber
      ? [getNumberGlyphTitle(candidate.listNumber)]
      : []),
  ]
  return notes.length > 0
    ? `${[getSignChipName(candidate), ...notes].join('; ')}.`
    : null
}

export function getDoubtfulBaseTitle(filedWord: string): string {
  return `Doubtful: ePSD2 files this base under ${filedWord}, but a review found it cannot write the word (no sign in common, not alike in sound).`
}
