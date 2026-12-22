import { SumerianWordDto } from 'sumerian-dictionary/infrastructure/sumerianWordDto'

export const incompatibleEntryMessage =
  'The dictionary server sent this entry in a form this page cannot read yet. Please try again later.'

const requiredArrays = [
  'lemma',
  'stems',
  'determinatives',
  'caseFrame',
  'emesal',
  'attingerSenses',
  'epsd2Senses',
  'attingerForms',
  'epsd2Forms',
  'attingerKeyRenderings',
  'attingerVariantRenderings',
  'epsd2BaseRenderings',
  'epsd2FormRenderings',
  'compounds',
  'nameCompounds',
  'crossReferences',
  'aliases',
  'akkadianEquivalents',
  'citations',
] as const

export class IncompatibleEntryError extends Error {
  constructor() {
    super(incompatibleEntryMessage)
    this.name = 'IncompatibleEntryError'
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasPeriodObjects(attestation: Record<string, unknown>): boolean {
  const periods = attestation.periods
  return (
    periods === undefined ||
    (Array.isArray(periods) &&
      periods.every(
        (period) => isRecord(period) && typeof period.name === 'string',
      ))
  )
}

const entryChecks: readonly ((value: Record<string, unknown>) => boolean)[] = [
  (value) => typeof value._id === 'string',
  (value) => requiredArrays.every((key) => Array.isArray(value[key])),
  (value) => isRecord(value.attestation) && hasPeriodObjects(value.attestation),
  (value) => isRecord(value.sources),
  (value) => isRecord(value.match),
]

export function isSumerianWordDto(value: unknown): value is SumerianWordDto {
  return isRecord(value) && entryChecks.every((check) => check(value))
}

export function assertSumerianWordDto(value: unknown): SumerianWordDto {
  if (isSumerianWordDto(value)) {
    return value
  }
  throw new IncompatibleEntryError()
}
