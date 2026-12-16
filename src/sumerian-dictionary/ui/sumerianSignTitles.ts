import {
  SignCandidate,
  SignPosition,
  SignPositionKind,
} from 'sumerian-dictionary/domain/SumerianWordParts'
import { getSandhiReading } from 'sumerian-dictionary/domain/sumerianSigns'
import { knownWrongCharacterWarning } from 'sumerian-dictionary/ui/SumerianCuneiform'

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

export function getSignChipTitle(
  position: SignPosition,
  candidate: SignCandidate,
): string {
  return [
    `${candidate.name} in ${signListText(candidate)}`,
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
  ].join('; ')
}

export function getDoubtfulBaseTitle(filedWord: string): string {
  return `Doubtful: ePSD2 files this base under ${filedWord}, but a review found it cannot write the word (no sign in common, not alike in sound).`
}
