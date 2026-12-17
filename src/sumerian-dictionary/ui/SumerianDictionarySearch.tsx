import React, { useEffect, useLayoutEffect, useState } from 'react'
import withData from 'http/withData'
import usePromiseEffect from 'common/hooks/usePromiseEffect'
import ErrorAlert from 'common/errors/ErrorAlert'
import { Session } from 'auth/Session'
import SumerianDictionaryService from 'sumerian-dictionary/application/SumerianDictionaryService'
import {
  sumerianSearchPageSize,
  SumerianSearchResult,
} from 'sumerian-dictionary/domain/SumerianWordSummary'
import { SumerianSearchState } from 'sumerian-dictionary/ui/sumerianDictionaryPage'
import { getSearchStatus } from 'sumerian-dictionary/ui/sumerianSearchStatus'
import SumerianDictionaryResultsList, {
  ResultFocusRequest,
} from 'sumerian-dictionary/ui/SumerianDictionaryResultsList'
import SumerianDictionaryShowMore from 'sumerian-dictionary/ui/SumerianDictionaryShowMore'
import {
  findSearchPage,
  keepSearchPage,
  SumerianSearchPageState,
} from 'sumerian-dictionary/ui/sumerianSearchPageCache'

interface SearchProps {
  state: SumerianSearchState
  submission: string
  session: Session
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

function useKeptPage(
  session: Session,
  submission: string,
): SumerianSearchPageState | undefined {
  const [kept] = useState(() => findSearchPage(session, submission))
  useLayoutEffect(() => {
    if (kept) {
      window.scrollTo(0, kept.scrollY)
    }
  }, [kept])
  return kept
}

function SearchResults({
  data,
  ...props
}: SearchProps & { data: SumerianSearchResult }): JSX.Element {
  const { session, submission } = props
  const kept = useKeptPage(session, submission)
  const [more, setMore] = useState(kept?.more ?? [])
  const [offset, setOffset] = useState(kept?.offset ?? data.entries.length)
  const [exhausted, setExhausted] = useState(kept?.exhausted ?? false)
  const [loading, setLoading] = useState(false)
  const [focusRequest, setFocusRequest] = useState<ResultFocusRequest | null>(
    null,
  )
  const [error, setError] = useState<Error | null>(null)
  const [run] = usePromiseEffect()
  const entries = [...data.entries, ...more]
  const remaining = data.total - entries.length
  useStatus(
    props.onStatus,
    getSearchStatus(props.state, entries.length, data.total),
  )
  useLayoutEffect(
    () => (): void =>
      keepSearchPage(session, submission, {
        firstPage: data,
        more,
        offset,
        exhausted,
        scrollY: window.scrollY,
      }),
    [session, submission, data, more, offset, exhausted],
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
        setFocusRequest({
          index: unseen.length > 0 ? entries.length : entries.length - 1,
        })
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
          focusRequest={focusRequest}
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
  (props, signal) => {
    const kept = findSearchPage(props.session, props.submission)
    return kept ? Promise.resolve(kept.firstPage) : searchPage(props, 0, signal)
  },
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
