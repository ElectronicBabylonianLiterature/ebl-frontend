import React, { useEffect, useState } from 'react'
import { ApiError } from 'http/ApiClient'
import { Button } from 'react-bootstrap'

export function invalidatesPhoto(error?: Error): boolean {
  return (
    error instanceof ApiError &&
    [401, 403, 404, 409].includes(error.status ?? 0)
  )
}

export function useAnnotationStage<T>(
  name: string,
  load: (signal: AbortSignal) => Promise<T>,
  invalidate?: (error: Error) => void,
): { data?: T; status: React.ReactNode; refresh: () => void } {
  const [attempt, retry] = useState(0)
  const [result, setResult] = useState<{ data?: T; error?: Error }>({})
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setResult({})
    load(signal).then(
      (data) => {
        if (!signal.aborted) setResult({ data })
      },
      (error: Error) => {
        if (signal.aborted) return
        if (invalidate && invalidatesPhoto(error)) invalidate(error)
        else setResult({ error })
      },
    )
    return () => controller.abort()
  }, [load, attempt, invalidate])
  const { data, error } = result
  return {
    data,
    refresh: () => retry(attempt + 1),
    status: error ? (
      <div role="alert">
        Could not load {name}. {error.message}{' '}
        <Button size="sm" onClick={() => retry(attempt + 1)}>
          Retry {name}
        </Button>
      </div>
    ) : data === undefined ? (
      <p role="status">Loading {name}…</p>
    ) : null,
  }
}
