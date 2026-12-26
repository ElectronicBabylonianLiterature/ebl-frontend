import React, { useEffect, useState } from 'react'
import _ from 'lodash'
import { Form } from 'react-bootstrap'
import WordService from 'dictionary/application/WordService'
import { NO_ENDING } from 'dictionary/domain/wordQuery'
import {
  NominalPatterns,
  PatternCount,
} from 'dictionary/domain/wordSearchResult'

const noPatterns: NominalPatterns = { patterns: [], endings: [] }

function useNominalPatterns(wordService: WordService): NominalPatterns {
  const [patterns, setPatterns] = useState(noPatterns)
  useEffect(() => {
    const controller = new AbortController()
    wordService
      .nominalPatterns(controller.signal)
      .then((found) => {
        if (!controller.signal.aborted) {
          setPatterns(found)
        }
      })
      .catch(_.noop)
    return () => controller.abort()
  }, [wordService])
  return patterns
}

function withSelected(
  counts: readonly PatternCount[],
  selected: string,
): readonly { value: string; count?: number }[] {
  return selected === '' ||
    selected === NO_ENDING ||
    counts.some(({ value }) => value === selected)
    ? counts
    : [{ value: selected }, ...counts]
}

function PatternOptions({
  counts,
  selected,
  prefix = '',
}: {
  counts: readonly PatternCount[]
  selected: string
  prefix?: string
}): JSX.Element {
  return (
    <>
      {withSelected(counts, selected).map(({ value, count }) => (
        <option key={value} value={value}>
          {`${prefix}${value}`}
          {count !== undefined && ` (${count.toLocaleString('en')})`}
        </option>
      ))}
    </>
  )
}

export default function NominalPatternSelector({
  pattern,
  ending,
  wordService,
  onChange,
}: {
  pattern: string
  ending: string
  wordService: WordService
  onChange: (change: { pattern: string } | { ending: string }) => void
}): JSX.Element {
  const { patterns, endings } = useNominalPatterns(wordService)
  return (
    <div className="search-form__pair">
      <Form.Select
        aria-label="Nominal pattern"
        value={pattern}
        onChange={(event) => onChange({ pattern: event.target.value })}
      >
        <option value="">Any pattern</option>
        <PatternOptions counts={patterns} selected={pattern} />
      </Form.Select>
      <Form.Select
        aria-label="Ending of the pattern"
        value={ending}
        onChange={(event) => onChange({ ending: event.target.value })}
      >
        <option value="">Any ending</option>
        <option value={NO_ENDING}>No ending</option>
        <PatternOptions counts={endings} selected={ending} prefix="-" />
      </Form.Select>
    </div>
  )
}
