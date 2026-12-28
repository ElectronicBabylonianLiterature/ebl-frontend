import React from 'react'
import { Form } from 'react-bootstrap'

export interface SwitchOption<Value extends string = string> {
  readonly value: Value
  readonly label: string
  readonly title?: string
}

function toggle<Value extends string>(
  selected: readonly Value[],
  value: Value,
): Value[] {
  return selected.includes(value)
    ? selected.filter((other) => other !== value)
    : [...selected, value]
}

export default function SwitchGroup<Value extends string>({
  id,
  allLabel,
  options,
  extraOptions = [],
  selected,
  onChange,
}: {
  id: string
  allLabel: string
  options: readonly SwitchOption<Value>[]
  extraOptions?: readonly SwitchOption<Value>[]
  selected: readonly Value[]
  onChange: (selected: Value[]) => void
}): JSX.Element {
  const values = options.map(({ value }) => value)
  const isAllSelected = values.every((value) => selected.includes(value))
  const toggleAll = (): void => {
    const extra = selected.filter((value) => !values.includes(value))
    onChange(isAllSelected ? extra : [...values, ...extra])
  }
  return (
    <div className="search-form__options">
      <Form.Check
        type="switch"
        id={`${id}-all`}
        label={allLabel}
        checked={isAllSelected}
        onChange={toggleAll}
      />
      {[...options, ...extraOptions].map(({ value, label, title }) => (
        <Form.Check
          key={value}
          type="switch"
          id={`${id}-${value}`.replace(/\s/g, '-')}
          label={label}
          title={title}
          checked={selected.includes(value)}
          onChange={() => onChange(toggle(selected, value))}
        />
      ))}
    </div>
  )
}
