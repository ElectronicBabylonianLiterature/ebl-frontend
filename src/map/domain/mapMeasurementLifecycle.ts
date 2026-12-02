import type { MutableRefObject } from 'react'
import type { Position } from 'geojson'
import type { Map as MapLibreMap, MapMouseEvent } from 'maplibre-gl'
import { MAP_STYLE_LOAD_EVENT } from 'map/maplibre/mapLayers'
import type { MeasurementMode } from 'map/domain/mapMeasurement'
import {
  addMeasurementLayers,
  removeMeasurementLayers,
  updateMeasurementGeometry,
} from 'map/domain/mapMeasurementLayers'
import { finitePosition } from 'map/domain/mapToolInput'

interface MeasurementState {
  readonly mode: MeasurementMode
  readonly positions: readonly Position[]
  readonly isActive: boolean
}

interface MeasurementActions {
  readonly addPoint: (position: Position) => void
  readonly handleKeyDown: (event: KeyboardEvent) => void
}

export type MeasurementKeyEvent = Pick<
  KeyboardEvent,
  'key' | 'defaultPrevented' | 'preventDefault' | 'repeat'
>

export function handleMeasurementKeyDown(
  event: MeasurementKeyEvent,
  hasPoints: boolean,
  actions: {
    readonly clear: () => void
    readonly removeLastPoint: () => void
    readonly close?: () => void
  },
): void {
  if (event.defaultPrevented) return
  if (event.key === 'Escape') {
    if (event.repeat) event.preventDefault()
    else if (hasPoints) {
      event.preventDefault()
      actions.clear()
    } else if (actions.close) {
      event.preventDefault()
      actions.close()
    }
  } else if (event.key === 'Backspace' && hasPoints) {
    event.preventDefault()
    actions.removeLastPoint()
  }
}

export function subscribeMeasurement(
  mapRef: MutableRefObject<MapLibreMap | null>,
  getState: () => MeasurementState,
  actions: MeasurementActions,
): (() => void) | undefined {
  const map = mapRef.current
  if (!map || !getState().isActive) return
  let isDisposed = false
  const isCurrentSubscription = (): boolean =>
    !isDisposed && mapRef.current === map

  const install = (): void => {
    if (!isCurrentSubscription()) return
    const { mode, positions } = getState()
    addMeasurementLayers(map)
    updateMeasurementGeometry(map, mode, positions)
  }
  const handleClick = (event: MapMouseEvent): void => {
    if (!isCurrentSubscription() || !getState().isActive) return
    const position = finitePosition(event.lngLat.lng, event.lngLat.lat)
    if (position) actions.addPoint(position)
  }
  const handleKeyDown = (event: KeyboardEvent): void => {
    if (isCurrentSubscription() && getState().isActive)
      actions.handleKeyDown(event)
  }

  map.on(MAP_STYLE_LOAD_EVENT, install)
  if (map.getStyle()) install()
  map.on('click', handleClick)
  const canvas = map.getCanvas()
  canvas.addEventListener('keydown', handleKeyDown)

  return () => {
    isDisposed = true
    canvas.removeEventListener('keydown', handleKeyDown)
    map.off(MAP_STYLE_LOAD_EVENT, install)
    map.off('click', handleClick)
    if (mapRef.current === map) removeMeasurementLayers(map)
  }
}
