import { findKingByOrderGlobal } from 'chronology/ui/Kings/Kings'
import { FosseyKing } from 'signs/domain/Sign'

export function fosseyKingLabel(king: FosseyKing): string | null {
  const found = findKingByOrderGlobal(king.orderGlobal)
  if (!found) {
    return null
  }
  const name = `${found.name}${king.isUncertain ? '?' : ''}`
  return found.date ? `${name}, ${found.date} BCE` : name
}
