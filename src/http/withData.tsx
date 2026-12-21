import React, { useEffect, useRef, useState } from 'react'
import Spinner from 'common/ui/Spinner'
import ErrorAlert from 'common/errors/ErrorAlert'
import ErrorBoundary from 'common/errors/ErrorBoundary'
import { isCancellation } from 'common/utils/abortError'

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
  const [error, setError] = useState<Error | null>(null)
  const requestSequence = useRef(0)
  const active = React.useContext(DataLoadingContext)
  const load = active || data !== null

  useEffect(
    () => {
      const requestId = ++requestSequence.current
      setError(null)
      if (!load) return
      if (!fullConfig.filter(props)) {
        setData(fullConfig.defaultData(props))
        return
      }
      if (!fullConfig.retainDataOnRefresh) setData(null)
      const controller = new AbortController()
      const { signal } = controller
      getter(props, signal)
        .then((resolvedData) => {
          if (!signal.aborted && requestSequence.current === requestId)
            setData(resolvedData)
        })
        .catch((resolvedError: Error) => {
          if (!isCancellation(resolvedError, signal)) setError(resolvedError)
        })
      return () => controller.abort()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [...fullConfig.watch(props), load, retryCount],
  )

  return { data, error, load }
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
    const { data, error, load } = useData(props, getter, fullConfig, retryCount)
    return (
      <ErrorBoundary>
        {load && !data && !error && (
          <div
            className="text-center my-5 withData-spinner"
            role={fullConfig.loadingMessage ? 'status' : undefined}
          >
            <Spinner>{fullConfig.loadingMessage}</Spinner>
          </div>
        )}
        <ErrorAlert
          error={error}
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
