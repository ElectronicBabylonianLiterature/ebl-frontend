import { ParsedQuery } from 'query-string'

export const MES_ZL_LIST = 'MZL'

const PRIME_LOOKALIKES = /['’ʹ]/g

export function normalizeMesZlNumber(number: string): string {
  return number.trim().replace(PRIME_LOOKALIKES, '′')
}

const LISTS_WITH_MES_ZL_NUMBERS: ReadonlySet<string> = new Set([
  MES_ZL_LIST,
  'LAK',
  'ABZ',
])

export function normalizeSignListNumber(
  listName: string,
  number: string,
): string {
  return LISTS_WITH_MES_ZL_NUMBERS.has(listName)
    ? normalizeMesZlNumber(number)
    : number
}

type Query = ParsedQuery<string | number | boolean>

export function normalizeQueryListNumber(query: Query): Query {
  const { listsName, listsNumber } = query
  return typeof listsName === 'string' && typeof listsNumber === 'string'
    ? { ...query, listsNumber: normalizeSignListNumber(listsName, listsNumber) }
    : query
}
