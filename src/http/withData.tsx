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

export type Config<PROPS, DATA> = {
  watch: (props: PROPS) => unknown[]
  filter: (props: PROPS) => boolean
  defaultData: (props: PROPS) => DATA | null
  retry?: boolean | ((error: Error) => boolean)
  retryFocus?: (props: PROPS) => RetryFocus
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
    const [data, setData] = useState<DATA | null>(null)
    const [failure, setFailure] = useState<{
      error: Error
      retried: boolean
    } | null>(null)
    const [retryRequestId, setRetryRequestId] = useState(0)
    const requestSequence = useRef(0)
    const error = failure?.error ?? null
    const { retry } = fullConfig
    const focus = fullConfig.retryFocus?.(props)
    const canRetry =
      error && (typeof retry === 'function' ? retry(error) : retry)

    function retryRequest(): void {
      if (focus) focus.target.current = focus.requestKey
      setRetryRequestId(requestSequence.current + 1)
    }

    useEffect(
      () => {
        const requestId = requestSequence.current + 1
        requestSequence.current = requestId
        const abortController = new AbortController()
        const isCurrent = (): boolean =>
          requestSequence.current === requestId &&
          !abortController.signal.aborted
        setFailure(null)
        if (fullConfig.filter(props)) {
          setData(null)
          getter(props, abortController.signal)
            .then((resolvedData) => {
              if (isCurrent()) {
                setData(resolvedData)
              }
            })
            .catch((resolvedError) => {
              if (
                isCurrent() &&
                !isCancellation(resolvedError, abortController.signal)
              ) {
                setFailure({
                  error: resolvedError as Error,
                  retried:
                    requestId === retryRequestId ||
                    (focus !== undefined &&
                      focus.target.current === focus.requestKey),
                })
              }
            })
        } else {
          setData(fullConfig.defaultData(props))
        }
        return (): void => {
          abortController.abort()
        }
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [...fullConfig.watch(props), retryRequestId],
    )

    return (
      <ErrorBoundary>
        {!data && !error && (
          <div className="text-center my-5 withData-spinner">
            <Spinner />
          </div>
        )}
        <ErrorAlert
          error={error}
          onRetry={canRetry ? retryRequest : undefined}
          restoreFocus={failure?.retried}
        />
        {data && <WrappedComponent data={data} {...props} />}
      </ErrorBoundary>
    )
  }
}
