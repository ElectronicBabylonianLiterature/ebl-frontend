import { useEffect, useState, type MutableRefObject } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import {
  decodeHistoricalMaps,
  HISTORICAL_MAPS_PATH,
  type HistoricalMap,
} from 'map/domain/historicalMaps'
import useHistoricalMap from 'map/maplibre/useHistoricalMap'
import type { MapExperience } from 'map/ui/useMapExperience'

type Catalog = 'loading' | 'unavailable' | readonly HistoricalMap[]

export default function useHistoricalMapTool(
  mapRef: MutableRefObject<MapLibreMap | null>,
  claimCamera: () => void,
  experience: Pick<MapExperience, 'historicalMap' | 'setHistoricalMap'>,
) {
  const enabled = process.env.REACT_APP_ENABLE_HISTORICAL_MAPS === 'true'
  const [catalog, setCatalog] = useState<Catalog>('loading')
  const [catalogAttempt, setCatalogAttempt] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    setCatalog('loading')
    fetch(`${HISTORICAL_MAPS_PATH}/catalog.json`, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok)
          throw new Error('Historical maps catalog is unavailable')
        const maps = decodeHistoricalMaps(await response.json())
        if (!controller.signal.aborted) setCatalog(maps)
      })
      .catch(() => {
        if (!controller.signal.aborted) setCatalog('unavailable')
      })
    return () => controller.abort()
  }, [enabled, catalogAttempt])

  const maps = typeof catalog === 'string' ? [] : catalog
  const selected = maps.find(({ id }) => id === experience.historicalMap?.id)
  const opacity =
    experience.historicalMap?.opacity ??
    Math.round((selected?.defaultOpacity ?? 0) * 100)
  const layer = useHistoricalMap(mapRef, claimCamera, selected, opacity / 100)
  return {
    enabled,
    maps,
    selected,
    opacity,
    ...layer,
    catalogStatus: typeof catalog === 'string' ? catalog : 'ready',
    hasRequestedMap: experience.historicalMap !== undefined,
    requestedMapMissing:
      typeof catalog !== 'string' &&
      Boolean(experience.historicalMap && !selected),
    retryCatalog: () => setCatalogAttempt((attempt) => attempt + 1),
    select: (plan?: HistoricalMap) =>
      experience.setHistoricalMap(plan && { id: plan.id }),
    setOpacity: (value: number) => {
      if (selected)
        experience.setHistoricalMap({ id: selected.id, opacity: value })
    },
  }
}
