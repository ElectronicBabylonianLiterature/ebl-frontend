import React, { useEffect, useState } from 'react'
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
) {
  const [data, setData] = useState<DATA | null>(null)
  const [error, setError] = useState<Error | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const active = React.useContext(DataLoadingContext)
  const load = active || data !== null

  useEffect(
    () => {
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
          if (!signal.aborted) setData(resolvedData)
        })
        .catch((resolvedError: Error) => {
          if (!isCancellation(resolvedError, signal)) setError(resolvedError)
        })
      return () => controller.abort()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [...fullConfig.watch(props), load, retryCount],
  )

  const retry = () => setRetryCount((count) => count + 1)
  return { data, error, load, retry }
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
    const { data, error, load, retry } = useData(props, getter, fullConfig)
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
          onRetry={fullConfig.retry === true ? retry : undefined}
        />
        {data && <WrappedComponent data={data} {...props} />}
      </ErrorBoundary>
    )
  }
}
