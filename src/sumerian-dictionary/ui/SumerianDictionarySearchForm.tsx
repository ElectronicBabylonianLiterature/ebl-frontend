import React, { useState } from 'react'
import { Button, Form } from 'react-bootstrap'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import normalizeSumerianQuery from 'sumerian-dictionary/domain/normalizeSumerianQuery'
import {
  getSumerianSearchUrl,
  kindOptions,
  SearchOptions,
  SumerianSearchState,
  sourceOptions,
} from 'sumerian-dictionary/ui/sumerianDictionaryPage'

export const exampleQueries = ['lugal', 'dug₄', 'king', 'roi', 'szu']

function RadioGroup<T extends string>({
  name,
  label,
  options,
  value,
  onChange,
}: {
  name: string
  label: string
  options: SearchOptions<T>
  value: T
  onChange: (value: T) => void
}): JSX.Element {
  return (
    <fieldset className="SumerianDictionary__search-options">
      <legend className="SumerianDictionary__search-legend">{label}</legend>
      {options.map(([option, optionLabel]) => (
        <Form.Check
          key={option}
          inline
          type="radio"
          id={`sumerian-dictionary-${name}-${option}`}
          name={name}
          label={optionLabel}
          checked={value === option}
          onChange={(): void => onChange(option)}
        />
      ))}
    </fieldset>
  )
}

function useDraft(
  state: SumerianSearchState,
): [SumerianSearchState, (change: Partial<SumerianSearchState>) => void] {
  const { key } = useLocation()
  const [saved, setSaved] = useState<SumerianSearchState | null>(null)
  const [savedKey, setSavedKey] = useState(key)
  if (savedKey !== key) {
    setSavedKey(key)
    setSaved(null)
  }
  const draft = (savedKey === key && saved) || state
  return [draft, (change): void => setSaved({ ...draft, ...change })]
}

export default function SumerianDictionarySearchForm({
  state,
}: {
  state: SumerianSearchState
}): JSX.Element {
  const [{ query, kind, source }, change] = useDraft(state)
  const navigate = useNavigate()

  function handleSubmit(event: React.FormEvent<HTMLFormElement>): void {
    event.preventDefault()
    navigate(
      getSumerianSearchUrl({
        query: normalizeSumerianQuery(query),
        kind,
        source,
      }),
    )
  }

  return (
    <Form
      className="SumerianDictionary__search-form"
      onSubmit={handleSubmit}
      autoComplete="off"
    >
      <Form.Group controlId="sumerian-dictionary-query">
        <Form.Label className="fw-bold">Search Sumerian lemmata</Form.Label>
        <div className="SumerianDictionary__search-row">
          <Form.Control
            type="search"
            value={query}
            onChange={(event): void => change({ query: event.target.value })}
            placeholder="lugal, dug₄, king, roi…"
          />
          <Button type="submit" variant="primary">
            Search
          </Button>
        </div>
      </Form.Group>
      <div className="SumerianDictionary__search-filters">
        <RadioGroup
          name="kind"
          label="Kind"
          options={kindOptions}
          value={kind}
          onChange={(value): void => change({ kind: value })}
        />
        <RadioGroup
          name="source"
          label="Source"
          options={sourceOptions}
          value={source}
          onChange={(value): void => change({ source: value })}
        />
        <span className="SumerianDictionary__examples">
          Try:{' '}
          {exampleQueries.map((example) => (
            <Link
              key={example}
              to={getSumerianSearchUrl({
                query: normalizeSumerianQuery(example),
                kind,
                source,
              })}
            >
              {example}
            </Link>
          ))}
        </span>
      </div>
    </Form>
  )
}
