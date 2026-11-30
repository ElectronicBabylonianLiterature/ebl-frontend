import { ParsedQuery } from 'query-string'

export const MES_ZL_LIST = 'MZL'

const PRIME_LOOKALIKES = /['’ʹ]/g

export function normalizeMesZlNumber(number: string): string {
  return number.trim().replace(PRIME_LOOKALIKES, '′')
}

export function normalizeSignListNumber(
  listName: string,
  number: string,
): string {
  return listName === MES_ZL_LIST ? normalizeMesZlNumber(number) : number
}

type Query = ParsedQuery<string | number | boolean>

export function normalizeQueryListNumber(query: Query): Query {
  const { listsName, listsNumber } = query
  return typeof listsName === 'string' && typeof listsNumber === 'string'
    ? { ...query, listsNumber: normalizeSignListNumber(listsName, listsNumber) }
    : query
}
