import React, { useEffect, useState } from 'react'
import withData from 'http/withData'
import usePromiseEffect from 'common/hooks/usePromiseEffect'
import ErrorAlert from 'common/errors/ErrorAlert'
import SumerianDictionaryService from 'sumerian-dictionary/application/SumerianDictionaryService'
import {
  sumerianSearchPageSize,
  SumerianSearchResult,
  SumerianWordSummary,
} from 'sumerian-dictionary/domain/SumerianWordSummary'
import { SumerianSearchState } from 'sumerian-dictionary/ui/sumerianDictionaryPage'
import { getSearchStatus } from 'sumerian-dictionary/ui/sumerianSearchStatus'
import SumerianDictionaryResultsList from 'sumerian-dictionary/ui/SumerianDictionaryResultsList'
import SumerianDictionaryShowMore from 'sumerian-dictionary/ui/SumerianDictionaryShowMore'

interface SearchProps {
  state: SumerianSearchState
  submission: string
  sumerianDictionaryService: SumerianDictionaryService
  onStatus: (status: string) => void
}

function searchPage(
  { state, sumerianDictionaryService }: SearchProps,
  offset: number,
  signal: AbortSignal,
): Promise<SumerianSearchResult> {
  return sumerianDictionaryService.search(
    { ...state, limit: sumerianSearchPageSize, offset },
    signal,
  )
}

function useStatus(onStatus: (status: string) => void, status: string): void {
  useEffect(() => onStatus(status), [onStatus, status])
  useEffect(() => (): void => onStatus(''), [onStatus])
}

function SearchResults({
  data,
  ...props
}: SearchProps & { data: SumerianSearchResult }): JSX.Element {
  const [more, setMore] = useState<readonly SumerianWordSummary[]>([])
  const [offset, setOffset] = useState(data.entries.length)
  const [exhausted, setExhausted] = useState(false)
  const [loading, setLoading] = useState(false)
  const [focusIndex, setFocusIndex] = useState<number | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [run] = usePromiseEffect()
  const entries = [...data.entries, ...more]
  const remaining = data.total - entries.length
  useStatus(
    props.onStatus,
    getSearchStatus(props.state, entries.length, data.total),
  )

  function showMore(): void {
    setLoading(true)
    setError(null)
    run((signal) =>
      searchPage(props, offset, signal).then((result) => {
        const shown = new Set(entries.map((entry) => entry.id))
        const unseen = result.entries.filter((entry) => !shown.has(entry.id))
        setMore((previous) => [...previous, ...unseen])
        setOffset(offset + result.entries.length)
        setExhausted(unseen.length === 0)
        setFocusIndex(unseen.length > 0 ? entries.length : entries.length - 1)
        setLoading(false)
      }),
    ).catch((searchError: Error) => {
      setError(searchError)
      setLoading(false)
    })
  }

  return (
    <>
      {entries.length > 0 && (
        <SumerianDictionaryResultsList
          summaries={entries}
          focusIndex={focusIndex}
        />
      )}
      <ErrorAlert error={error} />
      {remaining > 0 && !exhausted && (
        <SumerianDictionaryShowMore
          remaining={remaining}
          loading={loading}
          onShowMore={showMore}
        />
      )}
    </>
  )
}

export default withData<SearchProps, unknown, SumerianSearchResult>(
  SearchResults,
  (props, signal) => searchPage(props, 0, signal),
  {
    watch: ({ state, submission }) => [
      state.query,
      state.kind,
      state.source,
      submission,
    ],
    retry: true,
  },
)
