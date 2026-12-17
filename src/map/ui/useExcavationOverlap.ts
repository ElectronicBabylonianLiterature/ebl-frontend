import { useCallback, useState } from 'react'

export interface ExcavationOverlap {
  readonly overlappingAreaIds: readonly string[]
  readonly selectClickedArea: (
    polygonId: string,
    overlappingPolygonIds: readonly string[],
  ) => void
}

export default function useExcavationOverlap(
  selectArea: (polygonId: string) => void,
): ExcavationOverlap {
  const [overlappingAreaIds, setOverlappingAreaIds] = useState<
    readonly string[]
  >([])
  const selectClickedArea = useCallback(
    (polygonId: string, overlappingPolygonIds: readonly string[]) => {
      setOverlappingAreaIds(
        overlappingPolygonIds.length > 1 ? overlappingPolygonIds : [],
      )
      selectArea(polygonId)
    },
    [selectArea],
  )
  return { overlappingAreaIds, selectClickedArea }
}
