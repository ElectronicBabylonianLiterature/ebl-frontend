import BibliographyService from 'bibliography/application/BibliographyService'
import BibliographyRepository from 'bibliography/infrastructure/BibliographyRepository'
import {
  ApiClientTestContext,
  createApiClientTestContext,
  path,
} from 'http/ApiClient.testSupport'
import { ApiError } from 'http/ApiClient'
import SignRepository from 'signs/infrastructure/SignRepository'

function createBibliographyContext(): ApiClientTestContext & {
  bibliography: BibliographyService
} {
  const context = createApiClientTestContext()
  const repository = new BibliographyRepository(context.apiClient)
  return { ...context, bibliography: new BibliographyService(repository) }
}

test('only interactive 404s are quiet for one ID', async (): Promise<void> => {
  const { bibliography, errorReporter } = createBibliographyContext()
  fetchMock
    .mockResponseOnce('', { status: 404 })
    .mockResponseOnce('', { status: 404 })
  await expect(bibliography.find('RN1', 'interactive')).rejects.toMatchObject({
    status: 404,
  })
  expect(errorReporter.captureException).not.toHaveBeenCalled()
  expect(fetchMock.mock.calls[0][1]).not.toHaveProperty('expectedStatus')

  await expect(bibliography.find('RN1')).rejects.toMatchObject({ status: 404 })
  expect(errorReporter.captureException).toHaveBeenCalledTimes(1)
  expect(errorReporter.captureException).toHaveBeenCalledWith(
    expect.any(ApiError),
    { endpoint: '/bibliography/RN1', method: 'GET', status: 404 },
  )
})

test.each([401, 500])(
  'reports interactive bibliography failures with HTTP %i',
  async (status: number): Promise<void> => {
    const { bibliography, errorReporter } = createBibliographyContext()
    fetchMock.mockResponseOnce('', { status })
    const request = bibliography.find('RN1', 'interactive')
    await expect(request).rejects.toMatchObject({ status })
    expect(errorReporter.captureException).toHaveBeenCalledTimes(1)
    expect(errorReporter.captureException).toHaveBeenCalledWith(
      expect.any(ApiError),
      {
        endpoint: '/bibliography/RN1',
        method: 'GET',
        status,
        ...(status === 401 ? { authError: true } : {}),
      },
    )
  },
)

test('reports a missing ID but resolves the batch', async (): Promise<void> => {
  const { apiClient, bibliography, errorReporter } = createBibliographyContext()
  const fetchJson = jest.spyOn(apiClient, 'fetchJson')
  fetchMock.mockResponseOnce('[]').mockResponseOnce('', { status: 404 })
  await expect(bibliography.findManyById(['missing'])).resolves.toEqual(
    new Map(),
  )
  expect(fetchJson).toHaveBeenNthCalledWith(2, '/bibliography/missing', false)
  expect(errorReporter.captureException).toHaveBeenCalledTimes(1)
  expect(errorReporter.captureException).toHaveBeenCalledWith(
    expect.any(ApiError),
    { endpoint: '/bibliography/missing', method: 'GET', status: 404 },
  )
})

test('reports a shared batch endpoint 404 once', async (): Promise<void> => {
  const { bibliography, errorReporter } = createBibliographyContext()
  fetchMock.mockResponseOnce('', { status: 404 })
  const firstBatch = bibliography.findManyById(['other'])
  const search = bibliography.find('other')
  const nextBatch = bibliography.findManyById(['other'])
  await Promise.all([
    expect(firstBatch).rejects.toMatchObject({ status: 404 }),
    expect(search).rejects.toMatchObject({ status: 404 }),
    expect(nextBatch).rejects.toMatchObject({ status: 404 }),
  ])
  expect(fetchMock).toHaveBeenCalledTimes(1)
  expect(errorReporter.captureException).toHaveBeenCalledTimes(1)
  expect(errorReporter.captureException).toHaveBeenCalledWith(
    expect.any(ApiError),
    { endpoint: '/bibliography/list', method: 'GET', status: 404 },
  )
})

test('the converter only opts out of 422 responses', async () => {
  const { apiClient, errorReporter } = createApiClientTestContext()
  const signs = new SignRepository(apiClient)
  fetchMock
    .mockResponseOnce('', { status: 422 })
    .mockResponseOnce('', { status: 503 })
  await expect(signs.getUnicodeFromAtf('invalid')).rejects.toMatchObject({
    status: 422,
  })
  expect(errorReporter.captureException).not.toHaveBeenCalled()
  await expect(signs.getUnicodeFromAtf('kur')).rejects.toMatchObject({
    status: 503,
  })
  expect(errorReporter.captureException).toHaveBeenCalledTimes(1)
  expect(errorReporter.captureException).toHaveBeenCalledWith(
    expect.objectContaining({
      message: 'API request failed (HTTP 503)',
      data: {},
    }),
    {
      endpoint: '/signs/transliteration/[redacted]',
      method: 'GET',
      status: 503,
    },
  )
})

describe('Reporting boundaries', () => {
  test('a handled conversion error rejects without reporting or forwarding the policy to fetch', async () => {
    const { apiClient, errorReporter } = createApiClientTestContext()
    fetchMock.mockResponseOnce(
      JSON.stringify({ description: 'Invalid transliteration' }),
      { status: 422 },
    )
    await expect(
      apiClient.fetchJson(path, false, undefined, { expectedStatus: 422 }),
    ).rejects.toMatchObject({ status: 422, message: 'Invalid transliteration' })
    expect(errorReporter.captureException).not.toHaveBeenCalled()
    expect(fetchMock.mock.calls[0][1]).not.toHaveProperty('expectedStatus')
  })

  test.each([404, 500, 503])(
    'still reports HTTP %i on a read that expects validation failures',
    async (status) => {
      const { apiClient, errorReporter } = createApiClientTestContext()
      fetchMock.mockResponseOnce('', { status })
      await expect(
        apiClient.fetchJson(path, false, undefined, { expectedStatus: 422 }),
      ).rejects.toMatchObject({ status })
      expect(errorReporter.captureException).toHaveBeenCalledWith(
        expect.any(ApiError),
        { endpoint: path, method: 'GET', status },
      )
    },
  )

  test.each([409, 422, 503])(
    'reports failed saves (HTTP %i)',
    async (status) => {
      const { apiClient, errorReporter } = createApiClientTestContext()
      fetchMock.mockResponseOnce('', { status })
      await expect(apiClient.putJson(path, {})).rejects.toMatchObject({
        status,
      })
      expect(errorReporter.captureException).toHaveBeenCalledWith(
        expect.any(ApiError),
        { endpoint: path, method: 'PUT', status },
      )
    },
  )

  test('only reports the final token failure when the retry also fails', async () => {
    const { apiClient, auth, errorReporter } = createApiClientTestContext()
    const failure = new Error('Second attempt failed')
    auth.getAccessToken
      .mockRejectedValueOnce(new Error('Retry'))
      .mockRejectedValueOnce(failure)
    await expect(apiClient.fetchJson(path, true)).rejects.toBe(failure)
    expect(errorReporter.captureException).toHaveBeenCalledTimes(1)
    expect(errorReporter.captureException).toHaveBeenCalledWith(
      failure,
      expect.objectContaining({ event: 'auth_token_error', attempt: 1 }),
    )
  })

  test('does not retry or report cancelled token requests', async () => {
    const { apiClient, auth, errorReporter } = createApiClientTestContext()
    const cancellation = new DOMException('Cancel', 'AbortError')
    auth.getAccessToken.mockRejectedValueOnce(cancellation)
    await expect(apiClient.fetchJson(path, true)).rejects.toBe(cancellation)
    expect(auth.getAccessToken).toHaveBeenCalledTimes(1)
    expect(errorReporter.captureException).not.toHaveBeenCalled()
  })
})

test('does not duplicate a token failure already captured by the auth provider', async () => {
  const { apiClient, auth, errorReporter } = createApiClientTestContext()
  const error = Object.assign(new Error('Authentication failed'), {
    __captured: true,
  })
  auth.getAccessToken.mockRejectedValue(error)
  await expect(apiClient.fetchJson(path, true)).rejects.toBe(error)
  expect(errorReporter.captureException).not.toHaveBeenCalled()
})

test('reports the Library route without search terms on a failed read', async () => {
  const { apiClient, errorReporter } = createApiClientTestContext()
  const url = '/fragments/query?transliteration=unpublished&lemmas=private'
  fetchMock.mockResponseOnce('', { status: 503 })
  await expect(apiClient.fetchJson(url, false)).rejects.toMatchObject({
    status: 503,
  })
  expect(fetchMock.mock.calls[0][0]).toContain(url)
  expect(errorReporter.captureException).toHaveBeenCalledWith(
    expect.any(ApiError),
    { endpoint: '/fragments/query', method: 'GET', status: 503 },
  )
})

test.each([
  ['/fragments/K.1/lemmatization', 'unpublished reading'],
  ['/corpus/1/alignment', { line: 'unpublished alignment' }],
])(
  'keeps response text for the editor only on %s',
  async (endpoint, description) => {
    const { apiClient, errorReporter } = createApiClientTestContext()
    const data = { title: 'Invalid input', description }
    fetchMock.mockResponseOnce(JSON.stringify(data), { status: 422 })
    await expect(apiClient.putJson(endpoint, {})).rejects.toMatchObject({
      message: expect.stringContaining('unpublished'),
      data,
    })
    const [[reported, info]] = errorReporter.captureException.mock.calls
    expect(reported.message).toBe('API request failed (HTTP 422)')
    expect(reported.stack).not.toContain('unpublished')
    expect(reported.data).toEqual({})
    expect(info).toEqual({ method: 'PUT', endpoint, status: 422 })
  },
)

test('drops search terms before reporting a token failure', async () => {
  const { apiClient, auth, errorReporter } = createApiClientTestContext()
  const error = new Error('Authentication failed')
  auth.getAccessToken.mockRejectedValue(error)
  await expect(
    apiClient.fetchJson('/fragments/query?lemmas=private', true),
  ).rejects.toBe(error)
  expect(errorReporter.captureException).toHaveBeenCalledWith(
    error,
    expect.objectContaining({ endpoint: '/fragments/query' }),
  )
})
