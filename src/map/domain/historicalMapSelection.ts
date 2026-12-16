import { HISTORICAL_MAP_ID } from 'map/domain/historicalMaps'

export interface HistoricalMapSelection {
  readonly id: string
  readonly opacity?: number
}

export function normalizeHistoricalMapSelection(
  selection: HistoricalMapSelection | undefined,
): HistoricalMapSelection | undefined {
  if (!selection || !HISTORICAL_MAP_ID.test(selection.id)) return undefined
  const { id, opacity } = selection
  return opacity !== undefined &&
    Number.isInteger(opacity) &&
    opacity >= 0 &&
    opacity <= 100
    ? { id, opacity }
    : { id }
}

export function parseHistoricalMapSelection(
  id: string,
  rawOpacity: string,
): HistoricalMapSelection | undefined {
  return normalizeHistoricalMapSelection({
    id,
    opacity: /^\d{1,3}$/.test(rawOpacity) ? Number(rawOpacity) : undefined,
  })
}
