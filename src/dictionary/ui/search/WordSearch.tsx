import React, { useEffect, useRef, useState } from 'react'
import { Button } from 'react-bootstrap'
import { Link } from 'react-router-dom'

import withData from 'http/withData'
import ErrorAlert from 'common/errors/ErrorAlert'
import { isCancellation } from 'common/utils/abortError'
import WordService from 'dictionary/application/WordService'
import { wordQueryUrl } from 'dictionary/application/wordQueryUrl'
import {
  EBLA,
  PROPER_NOUN,
  WordQuery,
  completeWordQuery,
  defaultWordQuery,
} from 'dictionary/domain/wordQuery'
import { WordSearchResult } from 'dictionary/domain/wordSearchResult'
import WordResult from 'dictionary/ui/search/WordResult'

import 'dictionary/ui/search/wordSearch.sass'

const PAGE_SIZE = 100

interface Props {
  query: WordQuery
  wordService: WordService
}

function countOf(count: number, singular: string): string {
  return `${count.toLocaleString('en')} ${singular}${count === 1 ? '' : 's'}`
}

function Total({
  query,
  result: { total, properNouns, onlyFromEbla = 0 },
}: {
  query: WordQuery
  result: WordSearchResult
}): JSX.Element {
  const { pos, source, period } = completeWordQuery(query)
  const isEverySource = source.length === defaultWordQuery.source.length
  return (
    <p className="word-search__total" role="status">
      <strong>{total > 0 ? countOf(total, 'word') : 'No words found.'}</strong>
      {total === 0 && !isEverySource && ' Try all sources.'}
      {properNouns > 0 && !pos.includes(PROPER_NOUN) && (
        <>
          {' '}
          <Link to={wordQueryUrl({ ...query, pos: [...pos, PROPER_NOUN] })}>
            {countOf(properNouns, 'proper noun')} also{' '}
            {properNouns === 1 ? 'matches' : 'match'}
          </Link>
        </>
      )}
      {onlyFromEbla > 0 && !period.includes(EBLA) && (
        <>
          {' '}
          <Link to={wordQueryUrl({ ...query, period: [EBLA, ...period] })}>
            {countOf(onlyFromEbla, 'word')} known only from Ebla also{' '}
            {onlyFromEbla === 1 ? 'matches' : 'match'}
          </Link>
        </>
      )}
    </p>
  )
}

function useMoreWords({
  query,
  wordService,
  data,
}: Props & { data: WordSearchResult }) {
  const [items, setItems] = useState(data.items)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])

  const loadMore = async (): Promise<void> => {
    const { signal } = (controller.current = new AbortController())
    setIsLoading(true)
    setError(null)
    try {
      const next = await wordService.search(query, items.length, signal)
      if (!signal.aborted) {
        setItems([...items, ...next.items])
      }
    } catch (error) {
      if (!isCancellation(error, signal)) {
        setError(error as Error)
      }
    } finally {
      if (!signal.aborted) {
        setIsLoading(false)
      }
    }
  }
  return { items, isLoading, error, loadMore }
}

function WordSearch(props: Props & { data: WordSearchResult }): JSX.Element {
  const { query, data } = props
  const { items, isLoading, error, loadMore } = useMoreWords(props)
  const left = data.total - items.length
  return (
    <section aria-label="Search results" className="word-search">
      <Total query={query} result={data} />
      <ol className="word-search__results">
        {items.map((word) => (
          <WordResult key={word._id} word={word} />
        ))}
      </ol>
      <ErrorAlert error={error} />
      {left > 0 && (
        <Button
          variant="outline-primary"
          disabled={isLoading}
          onClick={loadMore}
        >
          {isLoading
            ? 'Loading…'
            : `Show ${Math.min(PAGE_SIZE, left)} more of ${left.toLocaleString('en')}`}
        </Button>
      )}
    </section>
  )
}

export default withData<Props, Props, WordSearchResult>(
  WordSearch,
  ({ query, wordService }, signal) => wordService.search(query, 0, signal),
  { watch: ({ query }) => [query] },
)
