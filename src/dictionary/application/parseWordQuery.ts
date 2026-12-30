import _ from 'lodash'
import { parse } from 'common/utils/queryString'
import {
  EBLA,
  PROPER_NOUN,
  WordQuery,
  compactWordQuery,
  defaultWordQuery,
  vowelClasses,
} from 'dictionary/domain/wordQuery'

type ParsedValue = string | null | readonly (string | null)[] | undefined

const textFields = ['word', 'meaning', 'root', 'pattern', 'ending'] as const

function toTexts(value: ParsedValue): string[] {
  return ([] as (string | null | undefined)[])
    .concat(value)
    .filter((item): item is string => typeof item === 'string' && item !== '')
}

function toKnownValues(
  value: ParsedValue,
  known: readonly string[],
): string[] | undefined {
  const values = _.intersection(toTexts(value), known)
  return values.length > 0 ? values : undefined
}

export default function parseWordQuery(search: string): WordQuery {
  const parsed = parse(search, { arrayFormat: 'none' })
  const lists = {
    vowelClass: toKnownValues(parsed.vowelClass, vowelClasses),
    pos: toKnownValues(parsed.pos, [...defaultWordQuery.pos, PROPER_NOUN]),
    // Older links have the sources under "origin".
    source: toKnownValues(
      parsed.source ?? parsed.origin,
      defaultWordQuery.source,
    ),
    period: toKnownValues(parsed.period, [EBLA, ...defaultWordQuery.period]),
  }
  return compactWordQuery({
    ..._.fromPairs(
      textFields.map((field) => [field, toTexts(parsed[field])[0] ?? '']),
    ),
    ..._.omitBy(lists, _.isUndefined),
  })
}
