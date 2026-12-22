import type { ParsedQuery } from 'query-string'
import { parse, stringify } from 'common/utils/queryString'
import normalizeSumerianQuery from 'sumerian-dictionary/domain/normalizeSumerianQuery'
import {
  SumerianSourceFilter,
  SumerianWordKind,
} from 'sumerian-dictionary/domain/SumerianWordSummary'

export const sumerianDictionaryPath = '/tools/sumerian-dictionary'

export const sumerianWordDescription =
  'Sumerian Dictionary entry at the electronic Babylonian Library (eBL).'

export interface SumerianSearchState {
  readonly query: string
  readonly kind: SumerianWordKind
  readonly source: SumerianSourceFilter
}

export type SearchOptions<T extends string> = readonly (readonly [T, string])[]

export const kindOptions: SearchOptions<SumerianWordKind> = [
  ['all', 'All'],
  ['words', 'Words'],
  ['names', 'Proper nouns'],
]

export const sourceOptions: SearchOptions<SumerianSourceFilter> = [
  ['any', 'Any source'],
  ['attinger', 'Attinger'],
  ['epsd2', 'ePSD2'],
]

const defaultKind: SumerianWordKind = 'words'
const defaultSource: SumerianSourceFilter = 'attinger'

function pick<T extends string>(
  value: ParsedQuery[string] | undefined,
  options: SearchOptions<T>,
): T | undefined {
  return options
    .map(([option]) => option)
    .find((candidate) => candidate === value)
}

export function getSumerianWordPageUrl(id: string): string {
  return `${sumerianDictionaryPath}/${encodeURIComponent(id)}`
}

export function parseSumerianSearch(search: string): SumerianSearchState {
  const parsed = parse(search)
  return {
    query:
      typeof parsed.query === 'string'
        ? normalizeSumerianQuery(parsed.query)
        : '',
    kind: pick(parsed.kind, kindOptions) ?? defaultKind,
    source: pick(parsed.source, sourceOptions) ?? defaultSource,
  }
}

export function getSumerianSearchUrl(state: SumerianSearchState): string {
  const search = stringify(
    {
      query: state.query,
      kind: state.kind === defaultKind ? '' : state.kind,
      source: state.source === defaultSource ? '' : state.source,
    },
    { skipEmptyString: true },
  )
  return search ? `${sumerianDictionaryPath}?${search}` : sumerianDictionaryPath
}
