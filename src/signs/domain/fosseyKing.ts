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
  const firsts = new Map<string | null, number>()
  fosseys.forEach((fossey, index) => {
    const dynasty = dynastyOf(fossey)
    if (!firsts.has(dynasty)) {
      firsts.set(dynasty, index)
    }
  })
  return _.sortBy([...firsts.entries()], ([dynasty]) =>
    dynasty === null ? Infinity : _.findIndex(Kings, ['dynastyName', dynasty]),
  ).map(([dynasty, first]) => ({
    name: dynasty ?? fosseyNoKing,
    anchor: `fossey-${_.kebabCase(dynasty ?? fosseyNoKing)}`,
    first,
  }))
}
