import _ from 'lodash'
import 'chronology/ui/Kings/Kings.sass'
import _kings from 'chronology/domain/Kings.json'
import { KingDateField } from 'chronology/domain/DateParameters'

export interface King {
  orderGlobal: number
  groupWith?: number
  dynastyNumber: string
  dynastyName: string
  orderInDynasty: string
  name: string
  date: string
  totalOfYears: string
  notes: string
  isNotInBrinkman?: boolean
}

export const Kings: King[] = _kings
const dynasties: string[] = _.uniq(_.map(Kings, 'dynastyName'))
export const brinkmanDynasties: string[] = dynasties.filter(
  (dynastyName) =>
    !!getKingsByDynasty(dynastyName).every((king) => king.isNotInBrinkman) ===
    false,
)

export function getKingsByDynasty(
  dynastyName: string,
): King[] | KingDateField[] {
  return _.filter(Kings, ['dynastyName', dynastyName])
}

export function findKingByOrderGlobal(orderGlobal: number): King | null {
  const king = _.find(Kings, ['orderGlobal', orderGlobal])
  return king ?? null
}
