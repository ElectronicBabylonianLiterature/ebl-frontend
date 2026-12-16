export type MapSelection =
  | {
      readonly type: 'excavation-area'
      readonly polygonId: string
    }
  | {
      readonly type: 'excavation-areas'
      readonly polygonIds: readonly string[]
    }

const EMPTY_POLYGON_IDS: readonly string[] = []

export function mapSelectionPolygonIds(
  selection: MapSelection | null,
): readonly string[] {
  if (!selection) return EMPTY_POLYGON_IDS
  return selection.type === 'excavation-area'
    ? [selection.polygonId]
    : selection.polygonIds
}

export function excavationAreaSelection(
  polygonIds: readonly string[],
): MapSelection | null {
  if (
    polygonIds.length === 0 ||
    polygonIds.some((id) => !id.trim()) ||
    new Set(polygonIds).size !== polygonIds.length
  ) {
    return null
  }
  return polygonIds.length === 1
    ? { type: 'excavation-area', polygonId: polygonIds[0] }
    : { type: 'excavation-areas', polygonIds }
}

export function serializeMapSelection(selection: MapSelection | null): string {
  if (!selection) return ''
  return selection.type === 'excavation-area'
    ? `area:${selection.polygonId}`
    : `areas:${JSON.stringify(selection.polygonIds)}`
}

export function parseMapSelection(value: string): MapSelection | null {
  if (value.startsWith('area:') && value.length > 'area:'.length) {
    return { type: 'excavation-area', polygonId: value.slice('area:'.length) }
  }
  if (!value.startsWith('areas:')) return null
  try {
    const ids: unknown = JSON.parse(value.slice('areas:'.length))
    return Array.isArray(ids) &&
      ids.length > 1 &&
      ids.every((id) => typeof id === 'string')
      ? excavationAreaSelection(ids)
      : null
  } catch {
    return null
  }
}
