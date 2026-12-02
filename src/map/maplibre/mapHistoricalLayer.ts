import type {
  Map as MapLibreMap,
  MapSourceDataEvent,
  RasterTileSource,
} from 'maplibre-gl'
import type { HistoricalMap } from 'map/domain/historicalMaps'
import { EXCAVATION_AREA_FILL_LAYER_ID } from 'map/domain/mapLayerIds'
import { clusterLayer, MAP_STYLE_LOAD_EVENT } from 'map/maplibre/mapLayers'

function layerId(plan: HistoricalMap): string {
  return `ebl-historical-map-${plan.id}`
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

function hasRenderableTiles(map: MapLibreMap, sourceId: string): boolean {
  return Boolean(map.style?.tileManagers[sourceId]?.getRenderableIds().length)
}

export function setHistoricalMapOpacity(
  map: MapLibreMap | null,
  plan: HistoricalMap | undefined,
  opacity: number,
): void {
  if (map && plan && map.getLayer(layerId(plan))) {
    map.setPaintProperty(layerId(plan), 'raster-opacity', opacity)
  }
}

export type HistoricalTileStatus = 'idle' | 'loading' | 'ready' | 'error'

interface HistoricalLayerOptions {
  readonly plan: HistoricalMap
  readonly attempt: number
  readonly getOpacity: () => number
  readonly ownsMap: () => boolean
  readonly setStatus: (status: HistoricalTileStatus) => void
}

class HistoricalMapLayer {
  private readonly id: string
  private active = true
  private installationFailed = false
  private checkTimer: ReturnType<typeof setTimeout> | undefined

  constructor(
    private readonly map: MapLibreMap,
    private readonly options: HistoricalLayerOptions,
  ) {
    this.id = layerId(options.plan)
  }

  subscribe(): () => void {
    this.map.on(MAP_STYLE_LOAD_EVENT, this.install)
    this.map.on('sourcedataloading', this.onSourceLoading)
    this.map.on('sourcedata', this.onSourceData)
    this.map.on('moveend', this.onIdle)
    this.map.on('idle', this.onIdle)
    this.install()

    return () => this.unsubscribe()
  }

  private unsubscribe(): void {
    this.active = false
    clearTimeout(this.checkTimer)
    this.map.off(MAP_STYLE_LOAD_EVENT, this.install)
    this.map.off('sourcedataloading', this.onSourceLoading)
    this.map.off('sourcedata', this.onSourceData)
    this.map.off('moveend', this.onIdle)
    this.map.off('idle', this.onIdle)
    if (!this.options.ownsMap() || !this.map.getStyle()) return
    if (this.map.getLayer(this.id)) this.map.removeLayer(this.id)
    if (this.map.getSource(this.id)) this.map.removeSource(this.id)
  }

  private isCurrentMap(): boolean {
    return this.active && this.options.ownsMap()
  }

  private isCurrentTile(event: MapSourceDataEvent): boolean {
    return (
      this.isCurrentMap() && event.sourceId === this.id && Boolean(event.coord)
    )
  }

  private install = (): void => {
    if (!this.isCurrentMap() || !this.map.getStyle()) return
    const { plan, attempt, getOpacity, setStatus } = this.options
    try {
      installLayer(this.map, plan, getOpacity(), attempt)
      this.installationFailed = false
      setStatus(hasRenderableTiles(this.map, this.id) ? 'ready' : 'loading')
    } catch {
      this.installationFailed = true
      setStatus('error')
    }
  }

  private onSourceData = (event: MapSourceDataEvent): void => {
    if (this.isCurrentTile(event)) this.scheduleCheck()
  }

  private onSourceLoading = (event: MapSourceDataEvent): void => {
    if (!this.isCurrentTile(event)) return
    if (!hasRenderableTiles(this.map, this.id))
      this.options.setStatus('loading')
    this.scheduleCheck()
  }

  private onIdle = (): void => {
    if (
      !this.isCurrentMap() ||
      this.installationFailed ||
      !this.map.getLayer(this.id)
    )
      return
    const { plan, getOpacity, setStatus } = this.options
    if (getOpacity() === 0 || !expectsVisibleTiles(this.map, plan)) {
      setStatus('idle')
    } else if (hasRenderableTiles(this.map, this.id)) {
      setStatus('ready')
    } else if (this.map.isSourceLoaded(this.id)) {
      setStatus('error')
    } else {
      setStatus('loading')
      this.scheduleCheck()
    }
  }

  private scheduleCheck(): void {
    if (this.checkTimer !== undefined) return
    this.checkTimer = setTimeout(() => {
      this.checkTimer = undefined
      this.onIdle()
    }, 120)
  }
}

export function observeHistoricalMapLayer(
  map: MapLibreMap,
  options: HistoricalLayerOptions,
): () => void {
  return new HistoricalMapLayer(map, options).subscribe()
}
