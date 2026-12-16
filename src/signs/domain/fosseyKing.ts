import _ from 'lodash'
import { findKingByOrderGlobal, Kings } from 'chronology/ui/Kings/Kings'
import { Fossey, FosseyKing } from 'signs/domain/Sign'

export function fosseyKingLabel(king: FosseyKing): string | null {
  const found = findKingByOrderGlobal(king.orderGlobal)
  if (!found) {
    return null
  }
  const name = `${found.name}${king.isUncertain ? '?' : ''}`
  return found.date ? `${name}, ${found.date} BCE` : name
}

export interface FosseyDynasty {
  readonly name: string
  readonly anchor: string
  readonly first: number
  readonly count: number
}

export const fosseyNoKing = 'No king given'

function dynastyOf(fossey: Fossey): string | null {
  return fossey.king
    ? (findKingByOrderGlobal(fossey.king.orderGlobal)?.dynastyName ?? null)
    : null
}

export function fosseyDynasties(
  fosseys: readonly Fossey[],
): readonly FosseyDynasty[] {
  const groups = new Map<string | null, { first: number; count: number }>()
  fosseys.forEach((fossey, index) => {
    const dynasty = dynastyOf(fossey)
    const group = groups.get(dynasty)
    if (group) {
      group.count += 1
    } else {
      groups.set(dynasty, { first: index, count: 1 })
    }
  })
  return _.sortBy([...groups.entries()], ([dynasty]) =>
    dynasty === null ? Infinity : _.findIndex(Kings, ['dynastyName', dynasty]),
  ).map(([dynasty, { first, count }]) => ({
    name: dynasty ?? fosseyNoKing,
    anchor: `fossey-${_.kebabCase(dynasty ?? fosseyNoKing)}`,
    first,
    count,
  }))
}
