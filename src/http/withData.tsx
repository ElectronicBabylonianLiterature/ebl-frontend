import React, { useEffect, useRef, useState } from 'react'
import Spinner from 'common/ui/Spinner'
import ErrorAlert from 'common/errors/ErrorAlert'
import ErrorBoundary from 'common/errors/ErrorBoundary'
import { isCancellation } from 'common/utils/abortError'
import type { RetryFocus } from 'http/useRetryFocus'

export type WithoutData<T> = Omit<T, 'data'>

export type WithData<PROPS, DATA> = PROPS & {
  data: DATA
}

type RetryPolicy = boolean | ((error: Error) => boolean)

export type Config<PROPS, DATA> = {
  watch: (props: PROPS) => unknown[]
  filter: (props: PROPS) => boolean
  defaultData: (props: PROPS) => DATA | null
  retry?: RetryPolicy
  retryFocus?: (props: PROPS) => RetryFocus
}

type Feedback = {
  error: Error
  state: 'failed' | 'retrying' | 'retried'
} | null

function RequestFeedback({
  feedback,
  retry,
  onRetry,
}: {
  feedback: Feedback
  retry?: RetryPolicy
  onRetry: (error: Error) => void
}): JSX.Element {
  const retrying = feedback?.state === 'retrying'
  const failure = retrying ? null : feedback
  const canRetry =
    failure && (typeof retry === 'function' ? retry(failure.error) : retry)
  return (
    <>
      {(canRetry || retrying) && (
        <span className="visually-hidden" role="status">
          {retrying && 'Retrying…'}
        </span>
      )}
      {failure ? (
        <ErrorAlert
          error={failure.error}
          onRetry={canRetry ? () => onRetry(failure.error) : undefined}
          restoreFocus={failure.state === 'retried'}
        />
      ) : (
        <div
          className="text-center my-5 withData-spinner"
          aria-hidden={retrying || undefined}
        >
          <Spinner />
        </div>
      )}
    </>
  )
}

function failureFeedback(
  error: Error,
  retryError: Error | undefined,
  focus?: RetryFocus,
): Feedback {
  if (isCancellation(error)) {
    return retryError ? { error: retryError, state: 'retried' } : null
  }
  const retried =
    retryError !== undefined ||
    (focus !== undefined && focus.target.current === focus.requestKey)
  return { error, state: retried ? 'retried' : 'failed' }
}

type DataRequest<DATA> = {
  data: DATA | null
  feedback: Feedback
  retryRequest: (error: Error) => void
}

function useDataRequest<PROPS, DATA>(
  props: PROPS,
  getter: (props: PROPS, signal: AbortSignal) => Promise<DATA>,
  config: Config<PROPS, DATA>,
): DataRequest<DATA> {
  const [data, setData] = useState<DATA | null>(null)
  const [feedback, setFeedback] = useState<Feedback>(null)
  const [retryRequestId, setRetryRequestId] = useState(0)
  const requestSequence = useRef(0)
  const focus = config.retryFocus?.(props)

  function retryRequest(error: Error): void {
    if (focus) focus.target.current = focus.requestKey
    setFeedback({ error, state: 'retrying' })
    setRetryRequestId(requestSequence.current + 1)
  }

  useEffect(
    () => {
      requestSequence.current += 1
      if (!config.filter(props)) {
        setFeedback(null)
        setData(config.defaultData(props))
        return
      }
      const retryError =
        requestSequence.current === retryRequestId ? feedback?.error : undefined
      if (!retryError) setFeedback(null)
      setData(null)
      const controller = new AbortController()
      getter(props, controller.signal).then(
        (result) => {
          if (controller.signal.aborted) return
          setFeedback(null)
          setData(result)
        },
        (error: Error) => {
          if (controller.signal.aborted) return
          setFeedback(failureFeedback(error, retryError, focus))
        },
      )
      return () => controller.abort()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [...config.watch(props), retryRequestId],
  )

  return { data, feedback, retryRequest }
}

export default function withData<PROPS, GETTER_PROPS, DATA>(
  WrappedComponent: React.ComponentType<WithData<PROPS, DATA>>,
  getter: (props: PROPS & GETTER_PROPS, signal: AbortSignal) => Promise<DATA>,
  config: Partial<Config<PROPS & GETTER_PROPS, DATA>> = {},
): React.ComponentType<PROPS & GETTER_PROPS> {
  const fullConfig: Config<PROPS & GETTER_PROPS, DATA> = {
    watch: () => [],
    filter: () => true,
    defaultData: () => null,
    retry: false,
    ...config,
  }
  return function ComponentWithData(props: PROPS & GETTER_PROPS): JSX.Element {
    const { data, feedback, retryRequest } = useDataRequest(
      props,
      getter,
      fullConfig,
    )

    return (
      <ErrorBoundary>
        {!data && (
          <RequestFeedback
            feedback={feedback}
            retry={fullConfig.retry}
            onRetry={retryRequest}
          />
        )}
        {data && <WrappedComponent data={data} {...props} />}
      </ErrorBoundary>
    )
  }
}
