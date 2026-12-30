import { stringify } from 'common/utils/queryString'
import { WordQuery, compactWordQuery } from 'dictionary/domain/wordQuery'

export function stringifyWordQuery(query: WordQuery, offset = 0): string {
  return stringify(
    { ...compactWordQuery(query), ...(offset > 0 && { offset }) },
    { arrayFormat: 'none' },
  )
}

export function wordQueryUrl(query: WordQuery): string {
  return `?${stringifyWordQuery(query)}`
}
