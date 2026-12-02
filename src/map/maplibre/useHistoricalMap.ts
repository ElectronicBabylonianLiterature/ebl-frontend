import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MutableRefObject,
} from 'react'
import type {
  Map as MapLibreMap,
  MapSourceDataEvent,
  RasterTileSource,
} from 'maplibre-gl'
import type { HistoricalMap } from 'map/domain/historicalMaps'
import { EXCAVATION_AREA_FILL_LAYER_ID } from 'map/domain/mapLayerIds'
import { clusterLayer, MAP_STYLE_LOAD_EVENT } from 'map/maplibre/mapLayers'

function layerId(historicalMap: HistoricalMap): string {
  return `ebl-historical-map-${historicalMap.id}`
}

function installLayer(
  map: MapLibreMap,
  plan: HistoricalMap,
  opacity: number,
  attempt: number,
): void {
  const id = layerId(plan)
  if (!map.getSource(id)) {
    map.addSource(id, {
      type: 'raster',
      tiles: [attempt ? `${plan.tileUrl}?retry=${attempt}` : plan.tileUrl],
      bounds: plan.bounds,
      minzoom: plan.minZoom,
      maxzoom: plan.maxZoom,
      tileSize: plan.tileSize,
    })
  }
  if (!map.getLayer(id)) {
    const before = [EXCAVATION_AREA_FILL_LAYER_ID, clusterLayer.id].find(
      (candidate) => map.getLayer(candidate),
    )
    map.addLayer(
      { id, type: 'raster', source: id, paint: { 'raster-opacity': opacity } },
      before,
    )
  }
}

function expectsVisibleTiles(map: MapLibreMap, plan: HistoricalMap): boolean {
  const source = map.getSource<RasterTileSource>(layerId(plan))
  return Boolean(
    source &&
    map
      .coveringTiles({
        tileSize: plan.tileSize,
        minzoom: plan.minZoom,
        maxzoom: plan.maxZoom,
        roundZoom: true,
      })
      .some((tile) => source.hasTile(tile)),
  )
}

type TileStatus = 'idle' | 'loading' | 'ready' | 'error'

interface TileState {
  readonly plan: HistoricalMap
  readonly attempt: number
  readonly status: TileStatus
}

export default function useHistoricalMap(
  mapRef: MutableRefObject<MapLibreMap | null>,
  claimCamera: () => void,
  selected: HistoricalMap | undefined,
  opacity: number,
) {
  const [attempt, setAttempt] = useState(0)
  const [tileState, setTileState] = useState<TileState>()
  const latestOpacity = useRef(opacity)
  latestOpacity.current = opacity

  useEffect(() => {
    if (!selected) return
    const setStatus = (status: TileStatus): void => {
      setTileState((current) =>
        current?.plan === selected &&
        current.attempt === attempt &&
        current.status === status
          ? current
          : { plan: selected, attempt, status },
      )
    }
    setStatus('loading')
    const map = mapRef.current
    if (!map) {
      setStatus('error')
      return
    }

    const id = layerId(selected)
    let active = true
    let receivedTile = false
    let installationFailed = false
    let checkTimer: ReturnType<typeof setTimeout> | undefined
    const ownsMap = (): boolean => mapRef.current === map
    const isCurrent = (): boolean => active && ownsMap()
    const install = (): void => {
      if (!isCurrent() || !map.getStyle()) return
      if (!map.getSource(id)) receivedTile = false
      try {
        installLayer(map, selected, latestOpacity.current, attempt)
        installationFailed = false
        setStatus(receivedTile ? 'ready' : 'loading')
      } catch {
        installationFailed = true
        setStatus('error')
      }
    }
    const onSourceData = (event: MapSourceDataEvent): void => {
      if (isCurrent() && event.sourceId === id && event.coord) {
        receivedTile = true
        setStatus('ready')
      }
    }
    const onIdle = (): void => {
      if (!isCurrent() || installationFailed || !map.getLayer(id)) return
      if (latestOpacity.current === 0 || !expectsVisibleTiles(map, selected)) {
        setStatus(receivedTile ? 'ready' : 'idle')
      } else if (map.isSourceLoaded(id)) {
        setStatus(receivedTile ? 'ready' : 'error')
      } else if (!receivedTile) {
        scheduleCheck()
      }
    }
    const scheduleCheck = (): void => {
      if (checkTimer !== undefined) return
      checkTimer = setTimeout(() => {
        checkTimer = undefined
        onIdle()
      }, 120)
    }
    const onSourceLoading = (event: MapSourceDataEvent): void => {
      if (isCurrent() && event.sourceId === id && event.coord) {
        if (!receivedTile) setStatus('loading')
        scheduleCheck()
      }
    }
    map.on(MAP_STYLE_LOAD_EVENT, install)
    map.on('sourcedataloading', onSourceLoading)
    map.on('sourcedata', onSourceData)
    map.on('moveend', onIdle)
    map.on('idle', onIdle)
    install()

    return () => {
      active = false
      clearTimeout(checkTimer)
      map.off(MAP_STYLE_LOAD_EVENT, install)
      map.off('sourcedataloading', onSourceLoading)
      map.off('sourcedata', onSourceData)
      map.off('moveend', onIdle)
      map.off('idle', onIdle)
      if (!ownsMap() || !map.getStyle()) return
      if (map.getLayer(id)) map.removeLayer(id)
      if (map.getSource(id)) map.removeSource(id)
    }
  }, [mapRef, selected, attempt])

  useEffect(() => {
    const map = mapRef.current
    if (map && selected && map.getLayer(layerId(selected))) {
      map.setPaintProperty(layerId(selected), 'raster-opacity', opacity)
    }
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

  const status =
    tileState?.plan === selected && tileState?.attempt === attempt
      ? tileState.status
      : 'loading'
  return {
    hasError: Boolean(selected && status === 'error'),
    isLoadingTiles: Boolean(selected && status === 'loading'),
    fitToPlan,
    retry: () => setAttempt((version) => version + 1),
  }
}
