import _ from 'lodash'
import { attestationPeriods } from 'dictionary/domain/attestationPeriods'

export interface WordQuery {
  readonly word?: string
  readonly meaning?: string
  readonly root?: string
  readonly pattern?: string
  readonly ending?: string
  readonly vowelClass?: readonly string[]
  readonly pos?: readonly string[]
  readonly source?: readonly string[]
  readonly period?: readonly string[]
}

export type CompleteWordQuery = Required<WordQuery>

interface QueryOption {
  readonly value: string
  readonly label: string
}

export const NO_ENDING = '-'
export const PROPER_NOUN = 'PROPER_NOUN'
export const EBLA = 'Ebla'
export const PERIOD_NOT_STATED = '-'

export const vowelClasses: readonly string[] = [
  'a/a',
  'a/i',
  'a/u',
  'e/e',
  'e/u',
  'i/i',
  'u/u',
]

export const wordClassOptions: readonly QueryOption[] = [
  { value: 'V', label: 'Verb' },
  { value: 'N', label: 'Noun' },
  { value: 'AJ', label: 'Adjective' },
  { value: 'AV', label: 'Adverb' },
  { value: 'OTHER', label: 'Other' },
]

export const properNounOption: QueryOption = {
  value: PROPER_NOUN,
  label: 'Proper nouns',
}

export const searchSources: readonly (QueryOption & {
  readonly shortLabel?: string
  readonly title: string
})[] = [
  {
    value: 'CDA',
    label: 'CDA',
    title: 'A Concise Dictionary of Akkadian, with its addenda',
  },
  { value: 'LAD', label: 'LAD', title: 'Leipzig Akkadian Dictionary' },
  {
    value: 'SAD',
    label: 'SAD',
    title: 'Supplement to the Akkadian Dictionaries',
  },
  { value: 'DAL', label: 'DAL', title: 'Digital Akkadian Lexicon' },
  {
    value: 'AFO_REGISTER',
    label: 'AfO Register',
    shortLabel: 'AfO',
    title: 'Akkadische Glossare und Indizes',
  },
  {
    value: 'INDEX',
    label: 'Lexicographical Index',
    shortLabel: 'Index',
    title: 'Words discussed in the indexed literature',
  },
  { value: 'ORACC', label: 'Oracc', title: 'Words from Oracc projects' },
  { value: 'EBL', label: 'eBL', title: 'Words added by eBL' },
]

export const eblaOption = {
  value: EBLA,
  label: 'Ebla',
  title: attestationPeriods[EBLA],
}

export const periodOptions: readonly (QueryOption & {
  readonly title: string
})[] = [
  ..._.map(_.omit(attestationPeriods, EBLA), (title, value) => ({
    value,
    label: value,
    title,
  })),
  {
    value: PERIOD_NOT_STATED,
    label: 'Not stated',
    title: 'No source names a period',
  },
]

export const defaultWordQuery: CompleteWordQuery = {
  word: '',
  meaning: '',
  root: '',
  pattern: '',
  ending: '',
  vowelClass: [],
  pos: wordClassOptions.map(({ value }) => value),
  source: searchSources.map(({ value }) => value),
  period: periodOptions.map(({ value }) => value),
}

function hasSameItems(
  first: readonly string[],
  second: readonly string[],
): boolean {
  return _.isEmpty(_.xor(first, second))
}

export function completeWordQuery(query: WordQuery): CompleteWordQuery {
  return { ...defaultWordQuery, ...query }
}

/** Leaves out whatever is empty or the default, so that URLs stay short. */
export function compactWordQuery(query: WordQuery): WordQuery {
  return _.pickBy(completeWordQuery(query), (value, field) =>
    typeof value === 'string'
      ? value.trim() !== ''
      : !hasSameItems(value, defaultWordQuery[field]),
  )
}

export function hasCriteria(query: WordQuery): boolean {
  const { source: _source, ...criteria } = compactWordQuery(query)
  const { pos, period } = completeWordQuery(query)
  return (
    !_.isEmpty(_.omit(criteria, 'pos', 'period')) ||
    !_.isEmpty(_.difference(defaultWordQuery.pos, pos)) ||
    !_.isEmpty(_.difference(defaultWordQuery.period, period))
  )
}

export function findQueryProblem(query: WordQuery): string | null {
  const { pos, source, period } = completeWordQuery(query)
  if (source.length === 0) {
    return 'Switch on at least one source.'
  }
  if (pos.length === 0) {
    return 'Switch on at least one part of speech.'
  }
  return period.length === 0 ? 'Switch on at least one period.' : null
}
