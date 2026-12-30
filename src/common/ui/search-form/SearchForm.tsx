import React, { PropsWithChildren, ReactNode } from 'react'
import { Button, Form } from 'react-bootstrap'
import HelpButton from 'common/ui/search-form/HelpButton'
import 'common/ui/search-form/searchForm.sass'

type FieldWidth = 'third' | 'half' | 'full'

export function SearchField({
  label,
  controlId,
  help,
  width = 'full',
  children,
}: PropsWithChildren<{
  label: string
  controlId?: string
  help?: ReactNode
  width?: FieldWidth
}>): JSX.Element {
  const labelId = `${controlId ?? label.replace(/\W+/g, '-').toLowerCase()}-label`
  return (
    <div
      className={`search-form__field search-form__field--${width}`}
      {...(!controlId && { role: 'group', 'aria-labelledby': labelId })}
    >
      <div className="search-form__label">
        {controlId ? (
          <label id={labelId} htmlFor={controlId}>
            {label}
          </label>
        ) : (
          <span id={labelId}>{label}</span>
        )}
        {help && <HelpButton label={label}>{help}</HelpButton>}
      </div>
      {children}
    </div>
  )
}

export default function SearchForm({
  label,
  disabled = false,
  hint,
  onSubmit,
  children,
}: PropsWithChildren<{
  label: string
  disabled?: boolean
  hint?: string
  onSubmit: () => void
}>): JSX.Element {
  return (
    <Form
      className="search-form"
      aria-label={label}
      onSubmit={(event) => {
        event.preventDefault()
        if (!disabled) {
          onSubmit()
        }
      }}
    >
      {children}
      <div className="search-form__field search-form__field--full search-form__submit">
        <Button type="submit" variant="primary" disabled={disabled}>
          Query
        </Button>
        {hint && <span role="status">{hint}</span>}
      </div>
    </Form>
  )
}
