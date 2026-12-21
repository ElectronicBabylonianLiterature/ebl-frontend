import React, { useId, useMemo, useState } from 'react'
import { Button } from 'react-bootstrap'
import {
  Geometry,
  isBoundingBoxLargeEnough,
} from 'fragmentarium/domain/annotation'
import { FragmentAnnotationState } from 'fragmentarium/ui/image-annotation/annotation-tool/fragmentAnnotationStateTypes'
import { maximumAnnotations } from 'fragmentarium/ui/image-annotation/annotation-tool/useAnnotationBoxes'

const fields = [
  ['x', 'Left'],
  ['y', 'Top'],
  ['width', 'Width'],
  ['height', 'Height'],
] as const

function Coordinates({
  geometry,
  editing,
  applyBox,
  disabled,
}: {
  geometry?: Geometry
  editing: boolean
  applyBox: (geometry: Geometry) => void
  disabled: boolean
}): JSX.Element {
  const [values, setValues] = useState({
    x: String(geometry?.x ?? 0),
    y: String(geometry?.y ?? 0),
    width: String(geometry?.width ?? 5),
    height: String(geometry?.height ?? 5),
  })
  const next = {
    type: 'RECTANGLE',
    x: Number(values.x),
    y: Number(values.y),
    width: Number(values.width),
    height: Number(values.height),
  }
  const complete = fields.every(
    ([key]) => values[key] !== '' && Number.isFinite(next[key]),
  )
  const inside =
    Math.min(next.x, next.y) >= 0 &&
    Math.max(next.x + next.width, next.y + next.height) <= 100
  const valid = complete && inside && isBoundingBoxLargeEnough(next)

  return (
    <fieldset disabled={disabled}>
      <legend className="fs-6">
        Box coordinates in percent of the photograph
      </legend>
      <div className="row g-2 align-items-end">
        {fields.map(([key, label]) => (
          <label key={key} className="col-6 col-lg-3">
            {label} (%)
            <input
              type="number"
              className="form-control"
              min={key === 'width' || key === 'height' ? 0.3 : 0}
              max={100}
              step="any"
              value={values[key]}
              onChange={(event) =>
                setValues({ ...values, [key]: event.currentTarget.value })
              }
            />
          </label>
        ))}
      </div>
      {!valid && (
        <p role="alert">
          Keep the box inside the photograph. Each side must be at least 0.3%.
        </p>
      )}
      <Button
        type="button"
        className="mt-2"
        disabled={!valid}
        onClick={() => applyBox(next)}
      >
        {editing ? 'Update box' : 'Create box'}
      </Button>
    </fieldset>
  )
}

export default function BoxControls({
  state,
  disabled,
}: {
  state: FragmentAnnotationState
  disabled: boolean
}): JSX.Element {
  const { annotations, toggled, annotation, selectBox, applyBox, onDelete } =
    state
  const geometry = toggled?.geometry ?? annotation.geometry
  const identifier = useId()
  const options = useMemo(
    () =>
      annotations.map(({ data, geometry }, index) => (
        <option key={data.id} value={data.id}>
          {index + 1}. {data.value || data.type} ({geometry.x.toFixed(1)}%,{' '}
          {geometry.y.toFixed(1)}%)
        </option>
      )),
    [annotations],
  )
  const atLimit = annotations.length >= maximumAnnotations
  return (
    <fieldset disabled={disabled} className="my-2">
      <label htmlFor={identifier}>Select a sign box</label>
      <select
        id={identifier}
        className="form-select"
        value={toggled?.data.id ?? ''}
        onChange={(event) => selectBox(event.currentTarget.value || undefined)}
      >
        <option value="">New box</option>
        {options}
      </select>
      <details className="my-2">
        <summary>
          {toggled ? 'Move or resize box' : 'Draw by coordinates'}
        </summary>
        <Coordinates
          key={JSON.stringify([toggled?.data.id, geometry])}
          geometry={geometry}
          editing={Boolean(toggled)}
          applyBox={applyBox}
          disabled={atLimit && !toggled}
        />
      </details>
      {(toggled || annotation.geometry) && (
        <Button
          type="button"
          variant="outline-secondary"
          onClick={() => selectBox()}
        >
          Cancel selection
        </Button>
      )}
      {toggled && (
        <Button
          type="button"
          variant="outline-danger"
          className="ms-2"
          onClick={() => void onDelete(toggled)}
        >
          Delete selected box
        </Button>
      )}
      {state.limitMessage || atLimit ? (
        <p role="alert">
          {state.limitMessage ??
            `Limit of ${maximumAnnotations} boxes reached. Delete boxes before adding more.`}
        </p>
      ) : null}
    </fieldset>
  )
}
