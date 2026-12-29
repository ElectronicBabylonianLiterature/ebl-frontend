import { ApiError } from 'http/ApiClient'
import FetchError from 'http/FetchError'

export default function isRetryableSearchError(error: Error): boolean {
  if (!(error instanceof ApiError)) return error instanceof FetchError
  const { status } = error
  return (
    status === 408 ||
    status === 409 ||
    status === 429 ||
    (status !== undefined && status >= 500 && status < 600)
  )
}
