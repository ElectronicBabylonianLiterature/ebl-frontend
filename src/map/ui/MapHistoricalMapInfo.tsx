import React from 'react'
import type { HistoricalMap } from 'map/domain/historicalMaps'
import type useHistoricalMapTool from 'map/ui/useHistoricalMapTool'

type HistoricalMapTool = ReturnType<typeof useHistoricalMapTool>

export function HistoricalMapSource({
  plan,
}: {
  readonly plan: HistoricalMap
}): JSX.Element {
  return (
    <details className="map-historical__source">
      <summary>Source and accuracy</summary>
      <p>{plan.attribution}</p>
      <p>{plan.description}</p>
    </details>
  )
}

function overlayMessage({
  catalogStatus,
  hasRequestedMap,
  requestedMapMissing,
  hasError,
  isLoadingTiles,
  selected,
  opacity,
}: HistoricalMapTool): string {
  if (requestedMapMissing)
    return 'The historical map in this link is unavailable. Open Historical maps to choose another plan or select None.'
  if (hasRequestedMap && catalogStatus === 'unavailable')
    return 'The historical map in this link could not be opened. Open Historical maps to retry.'
  if (!selected) return ''
  if (opacity === 0) return 'Historical overlay hidden at 0% opacity.'
  if (hasError) return 'This historical map could not be loaded.'
  return isLoadingTiles ? 'Loading historical map tiles…' : ''
}

export default function MapHistoricalMapInfo({
  tool,
  panelOpen,
}: {
  readonly tool: HistoricalMapTool
  readonly panelOpen: boolean
}): JSX.Element {
  const { selected } = tool
  const message = overlayMessage(tool)
  return (
    <>
      <p
        role="status"
        className={message ? 'map-historical__status' : 'visually-hidden'}
      >
        {message}
      </p>
      {selected && !panelOpen && (
        <div className="map-historical__overview">
          <p>Historical overlay · {selected.siteName}</p>
          <p className="map-historical__title">{selected.title}</p>
          <HistoricalMapSource plan={selected} />
        </div>
      )}
    </>
  )
}
