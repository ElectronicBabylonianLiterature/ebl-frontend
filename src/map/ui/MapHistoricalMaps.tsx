import React, { useId, useRef } from 'react'
import { Button, Form } from 'react-bootstrap'
import { HistoricalMapSource } from 'map/ui/MapHistoricalMapInfo'
import type useHistoricalMapTool from 'map/ui/useHistoricalMapTool'

type Props = ReturnType<typeof useHistoricalMapTool>

function statusMessage({ catalogStatus, maps }: Props): string {
  if (catalogStatus === 'loading') return 'Loading historical maps…'
  if (catalogStatus === 'unavailable')
    return 'The historical maps catalog could not be loaded.'
  if (maps.length === 0) return 'No historical maps are available.'
  return ''
}

export default function MapHistoricalMaps(props: Props): JSX.Element {
  const {
    maps,
    selected,
    opacity,
    select,
    setOpacity,
    catalogStatus,
    retryCatalog,
    requestedMapMissing,
    hasError,
    fitToPlan,
    retry,
  } = props
  const id = useId()
  const selector = useRef<HTMLSelectElement>(null)
  const status = useRef<HTMLParagraphElement>(null)
  const sites = [...new Set(maps.map(({ siteName }) => siteName))]
  const catalogMessage = statusMessage(props)
  const showPickerHint = !selected && !requestedMapMissing
  return (
    <div className="map-historical__controls">
      <p
        role="status"
        tabIndex={-1}
        ref={status}
        className={
          catalogMessage ? 'map-historical__status' : 'visually-hidden'
        }
      >
        {catalogMessage}
      </p>
      {catalogStatus === 'unavailable' && (
        <Button
          type="button"
          variant="outline-secondary"
          onClick={() => {
            status.current?.focus()
            retryCatalog()
          }}
        >
          Retry catalog
        </Button>
      )}
      {(maps.length > 0 || requestedMapMissing) && (
        <Form.Group controlId={`${id}-map`}>
          <Form.Label>Historical map</Form.Label>
          <select
            id={`${id}-map`}
            ref={selector}
            className="form-select"
            aria-describedby={showPickerHint ? `${id}-hint` : undefined}
            value={requestedMapMissing ? ':unavailable' : (selected?.id ?? '')}
            onChange={({ currentTarget }) =>
              select(
                maps.find(({ id: planId }) => planId === currentTarget.value),
              )
            }
          >
            {requestedMapMissing && (
              <option value=":unavailable" disabled>
                Unavailable map from link
              </option>
            )}
            <option value="">None</option>
            {sites.map((site) => (
              <optgroup key={site} label={site}>
                {maps
                  .filter(({ siteName }) => siteName === site)
                  .map((plan) => (
                    <option key={plan.id} value={plan.id}>
                      {plan.title}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          {showPickerHint && (
            <Form.Text id={`${id}-hint`}>
              Choose a plan to center the map on its site.
            </Form.Text>
          )}
        </Form.Group>
      )}
      {selected && (
        <>
          <p className="map-historical__title">{selected.title}</p>
          {hasError && (
            <Button
              type="button"
              variant="outline-secondary"
              onClick={() => {
                selector.current?.focus()
                retry()
              }}
            >
              Retry map
            </Button>
          )}
          <div className="map-historical__comparison">
            <div className="map-historical__opacity">
              <Form.Label htmlFor={`${id}-opacity`}>Opacity</Form.Label>{' '}
              <span aria-hidden="true">{opacity}%</span>
              <input
                id={`${id}-opacity`}
                className="form-range"
                type="range"
                min={0}
                max={100}
                value={opacity}
                aria-valuetext={`${opacity}%`}
                onChange={({ currentTarget }) =>
                  setOpacity(currentTarget.valueAsNumber)
                }
              />
            </div>
            <Button
              type="button"
              variant="outline-secondary"
              size="sm"
              onClick={fitToPlan}
            >
              Fit to plan
            </Button>
          </div>
          <div className="map-historical__context">
            <p>Overlay site · {selected.siteName}</p>
            <HistoricalMapSource key={selected.id} plan={selected} />
          </div>
        </>
      )}
    </div>
  )
}
