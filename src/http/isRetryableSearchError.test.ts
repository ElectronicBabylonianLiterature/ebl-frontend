import ApiFragmentRepository from 'fragmentarium/infrastructure/FragmentRepository'
import { ApiError } from 'http/ApiClient'
import { createApiClientTestContext } from 'http/ApiClient.testSupport'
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

it('distinguishes fetch failures from invalid response data', async () => {
  const { apiClient } = createApiClientTestContext()
  const repository = new ApiFragmentRepository(apiClient)
  fetchMock.mockRejectOnce(new TypeError('Failed to fetch'))
  fetchMock.mockResponseOnce(JSON.stringify({ items: null }))

  await expect(
    repository.query({}).catch(isRetryableSearchError),
  ).resolves.toBe(true)
  await expect(
    repository.query({}).catch(isRetryableSearchError),
  ).resolves.toBe(false)
  expect(isRetryableSearchError(new SyntaxError('Invalid JSON'))).toBe(false)
})
