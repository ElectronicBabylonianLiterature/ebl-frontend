import {
  ApiClientTestContext,
  createApiClientTestContext,
  path,
} from 'http/ApiClient.testSupport'

const pathWithQuery = `${path}?query=lugal&ids=o0032647`

let context: ApiClientTestContext

beforeEach(() => {
  context = createApiClientTestContext()
})

describe('Error context sent to the error reporter', () => {
  test('leaves the query string out of a failed request', async () => {
    const { apiClient, errorReporter } = context
    fetchMock.mockResponseOnce(JSON.stringify({ title: 'Error' }), {
      status: 500,
    })

    await expect(apiClient.fetchJson(pathWithQuery, false)).rejects.toThrow()
    expect(errorReporter.captureException).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'ApiError' }),
      expect.objectContaining({ endpoint: path }),
    )
  })

  test('leaves the query string out of a failed token request', async () => {
    const { apiClient, auth, errorReporter } = context
    const authError = new Error('Token expired')
    auth.getAccessToken.mockRejectedValue(authError)

    await expect(apiClient.fetchJson(pathWithQuery, true)).rejects.toThrow(
      'Token expired',
    )
    expect(errorReporter.captureException).toHaveBeenCalledWith(
      authError,
      expect.objectContaining({ endpoint: path }),
    )
  })
})
