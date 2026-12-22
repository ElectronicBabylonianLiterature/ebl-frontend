import { ApiError } from 'http/ApiClient'
import isRetryableSearchError from 'http/isRetryableSearchError'

it.each([408, 409, 429, 500, 503])('offers Retry for HTTP %i', (status) => {
  expect(isRetryableSearchError(new ApiError('Failure', {}, status))).toBe(true)
})

it.each([400, 401, 403, 404, 422])('does not retry HTTP %i', (status) => {
  expect(isRetryableSearchError(new ApiError('Failure', {}, status))).toBe(
    false,
  )
})

it('distinguishes fetch failures from invalid response data', () => {
  expect(isRetryableSearchError(new TypeError('Failed to fetch'))).toBe(true)
  expect(isRetryableSearchError(new SyntaxError('Invalid JSON'))).toBe(false)
})
