import React from 'react'
import { Button, ButtonGroup, Form } from 'react-bootstrap'
import {
  MAX_MEASUREMENT_POINTS,
  MEASUREMENT_DISCLAIMER,
} from 'map/domain/mapMeasurement'
import type { MeasurementController } from 'map/ui/useMapMeasurement'

interface Props {
  readonly measurement: MeasurementController
}

function CenterPointButton({
  measurement,
  className,
}: Props & { readonly className: string }): JSX.Element {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline-secondary"
      className={className}
      disabled={measurement.isAtPointLimit}
      onClick={measurement.addPointAtCenter}
      onKeyDown={measurement.handleKeyDown}
    >
      Add point at map center
    </Button>
  )
}

function MeasurementReadout({
  measurement,
  isOnMap = false,
}: Props & { readonly isOnMap?: boolean }): JSX.Element {
  return (
    <p
      className={
        isOnMap ? 'map-measure-placement__value' : 'map-measure__value'
      }
      role={isOnMap ? undefined : 'status'}
      aria-hidden={isOnMap || undefined}
    >
      {measurement.measurement.label}
      {measurement.isAtPointLimit
        ? ` Maximum of ${MAX_MEASUREMENT_POINTS} points reached.`
        : null}
    </p>
  )
}

export function MapMeasurePlacement({ measurement }: Props): JSX.Element {
  return (
    <div className="map-measure-placement">
      <span className="map-measure-placement__reticle" aria-hidden="true" />
      <div className="map-measure-placement__controls">
        <CenterPointButton
          measurement={measurement}
          className="map-measure-placement__add"
        />
        <MeasurementReadout measurement={measurement} isOnMap />
      </div>
    </div>
  )
}

export default function MapMeasurePanel({ measurement }: Props): JSX.Element {
  return (
    <div className="map-measure">
      <ButtonGroup size="sm" aria-label="Measurement type">
        <Button
          type="button"
          variant={
            measurement.mode === 'distance' ? 'secondary' : 'outline-secondary'
          }
          aria-pressed={measurement.mode === 'distance'}
          onClick={() => measurement.setMode('distance')}
        >
          Distance
        </Button>
        <Button
          type="button"
          variant={
            measurement.mode === 'area' ? 'secondary' : 'outline-secondary'
          }
          aria-pressed={measurement.mode === 'area'}
          onClick={() => measurement.setMode('area')}
        >
          Area
        </Button>
      </ButtonGroup>
      <Form.Check
        type="switch"
        id="map-measure-units"
        label="Imperial units"
        checked={measurement.units === 'imperial'}
        onChange={(event) =>
          measurement.setUnits(
            event.currentTarget.checked ? 'imperial' : 'metric',
          )
        }
      />
      <MeasurementReadout measurement={measurement} />
      <p className="map-measure__instructions">
        Click the map or add its center point (up to {MAX_MEASUREMENT_POINTS}).
        Backspace undoes; Escape clears.
      </p>
      <div className="map-measure__actions">
        <CenterPointButton
          measurement={measurement}
          className="map-measure__add"
        />
        <Button
          type="button"
          size="sm"
          variant="outline-secondary"
          disabled={measurement.pointCount === 0}
          onClick={measurement.removeLastPoint}
        >
          Undo point
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline-secondary"
          disabled={measurement.pointCount === 0}
          onClick={measurement.clear}
        >
          Clear
        </Button>
      </div>
      <p className="map-measure__disclaimer">{MEASUREMENT_DISCLAIMER}</p>
    </div>
  )
}
