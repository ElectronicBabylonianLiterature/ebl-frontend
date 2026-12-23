import React, { useRef, useState } from 'react'
import Spinner from 'common/ui/Spinner'
import ErrorAlert from 'common/errors/ErrorAlert'
import ErrorBoundary from 'common/errors/ErrorBoundary'
import { isCancellation } from 'common/utils/abortError'
import useWatchedRequest from 'http/useWatchedRequest'

export const DataLoadingContext = React.createContext(true)

export type WithoutData<T> = Omit<T, 'data'>

export type WithData<PROPS, DATA> = PROPS & {
  data: DATA
}

export type Config<PROPS, DATA> = {
  watch: (props: PROPS) => unknown[]
  filter: (props: PROPS) => boolean
  defaultData: (props: PROPS) => DATA | null
  loadingMessage?: string
  retainDataOnRefresh?: boolean
  retry?: boolean
}

function useData<PROPS, DATA>(
  props: PROPS,
  getter: (props: PROPS, signal: AbortSignal) => Promise<DATA>,
  fullConfig: Config<PROPS, DATA>,
  retryCount: number,
) {
  const [data, setData] = useState<DATA | null>(null)
  const [failure, setFailure] = useState<{
    error: Error
    retried: boolean
  } | null>(null)
  const previousRetry = useRef(retryCount)
  const active = React.useContext(DataLoadingContext)
  const load = active || data !== null

  useWatchedRequest(
    [...fullConfig.watch(props), load, retryCount],
    (signal) => {
      const retried = retryCount !== previousRetry.current
      previousRetry.current = retryCount
      setFailure(null)
      if (!load) return
      if (!fullConfig.filter(props)) {
        setData(fullConfig.defaultData(props))
        return
      }
      if (!fullConfig.retainDataOnRefresh) setData(null)
      getter(props, signal)
        .then((resolvedData) => {
          if (!signal.aborted) setData(resolvedData)
        })
        .catch((error: Error) => {
          if (!isCancellation(error, signal)) setFailure({ error, retried })
        })
    },
  )

  return { data, failure, load }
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
    const [retryCount, setRetryCount] = useState(0)
    const { data, failure, load } = useData(
      props,
      getter,
      fullConfig,
      retryCount,
    )
    return (
      <ErrorBoundary>
        {load && !data && !failure && (
          <div
            className="text-center my-5 withData-spinner"
            role={fullConfig.loadingMessage ? 'status' : undefined}
          >
            <Spinner>{fullConfig.loadingMessage}</Spinner>
          </div>
        )}
        <ErrorAlert
          error={failure?.error ?? null}
          restoreFocus={failure?.retried}
          onRetry={
            fullConfig.retry === true
              ? () =>
                  setRetryCount((currentRetryCount) => currentRetryCount + 1)
              : undefined
          }
        />
        {data && <WrappedComponent data={data} {...props} />}
      </ErrorBoundary>
    )
  }
}
