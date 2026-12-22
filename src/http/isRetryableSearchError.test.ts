import { ApiError } from 'http/ApiClient'
import isRetryableSearchError from 'http/isRetryableSearchError'

it.each([408, 409, 429, 500, 503, 599])(
  'offers Retry for HTTP %i',
  (status) => {
    const error = new ApiError('Failure', {}, status)
    expect(isRetryableSearchError(error)).toBe(true)
  },
)

it.each([400, 401, 403, 404, 422, 499, 600])(
  'does not retry HTTP %i',
  (status) => {
    const error = new ApiError('Failure', {}, status)
    expect(isRetryableSearchError(error)).toBe(false)
  },
)

it('does not retry an API error without an HTTP status', () => {
  expect(isRetryableSearchError(new ApiError('Failure', {}))).toBe(false)
})

it('distinguishes fetch failures from invalid response data', () => {
  expect(isRetryableSearchError(new TypeError('Failed to fetch'))).toBe(true)
  expect(isRetryableSearchError(new SyntaxError('Invalid JSON'))).toBe(false)
})
