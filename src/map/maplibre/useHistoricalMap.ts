import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import type { HistoricalMap } from 'map/domain/historicalMaps'
import {
  observeHistoricalMapLayer,
  setHistoricalMapOpacity,
  type HistoricalTileStatus,
} from 'map/maplibre/mapHistoricalLayer'

interface TileState {
  readonly plan: HistoricalMap
  readonly attempt: number
  readonly status: HistoricalTileStatus
}

function retainUnchangedStatus(
  current: TileState | undefined,
  next: TileState,
): TileState {
  return current?.plan === next.plan &&
    current.attempt === next.attempt &&
    current.status === next.status
    ? current
    : next
}

function useHistoricalTileStatus(
  mapRef: MutableRefObject<MapLibreMap | null>,
  selected: HistoricalMap | undefined,
  opacity: number,
  attempt: number,
): HistoricalTileStatus {
  const [tileState, setTileState] = useState<TileState>()
  const latestOpacity = useRef(opacity)
  latestOpacity.current = opacity

  useEffect(() => {
    if (!selected) return
    const setStatus = (status: HistoricalTileStatus): void => {
      const next = { plan: selected, attempt, status }
      setTileState((current) => retainUnchangedStatus(current, next))
    }
    setStatus('loading')
    const map = mapRef.current
    if (!map) {
      setStatus('error')
      return
    }

    return observeHistoricalMapLayer(map, {
      plan: selected,
      attempt,
      getOpacity: () => latestOpacity.current,
      ownsMap: () => mapRef.current === map,
      setStatus,
    })
  }, [mapRef, selected, attempt])

  return tileState?.plan === selected && tileState?.attempt === attempt
    ? tileState.status
    : 'loading'
}

export default function useHistoricalMap(
  mapRef: MutableRefObject<MapLibreMap | null>,
  claimCamera: () => void,
  selected: HistoricalMap | undefined,
  opacity: number,
) {
  const [attempt, setAttempt] = useState(0)
  const status = useHistoricalTileStatus(mapRef, selected, opacity, attempt)

  useEffect(() => {
    setHistoricalMapOpacity(mapRef.current, selected, opacity)
  }, [mapRef, opacity, selected])

  const fitToPlan = useCallback((): void => {
    const map = mapRef.current
    if (!map || !selected) return
    claimCamera()
    map.fitBounds(selected.bounds, {
      padding: 40,
      maxZoom: selected.maxZoom,
      duration: 0,
    })
  }, [mapRef, claimCamera, selected])

  useEffect(fitToPlan, [fitToPlan])

  return {
    hasError: Boolean(selected && status === 'error'),
    isLoadingTiles: Boolean(selected && status === 'loading'),
    fitToPlan,
    retry: () => setAttempt((version) => version + 1),
  }
}
