import * as Sentry from '@sentry/react'
import _ from 'lodash'
import SentryErrorReporter from 'common/errors/SentryErrorReporter'
import { ApiError } from 'http/ApiClient'
import Chance from 'chance'

const chance = new Chance('SentryErrorReporter')
const dsn = 'http://example.com/sentry'
const environment = 'test'

describe('beforeSend', () => {
  type BeforeSend = NonNullable<Sentry.BrowserOptions['beforeSend']>
  const errorEvent: Parameters<BeforeSend>[0] = { type: undefined }
  let init: jest.SpyInstance<void, Parameters<typeof Sentry.init>>
  let error: Error
  let beforeSend: BeforeSend

  beforeEach(() => {
    error = new Error(chance.sentence())
    init = jest.spyOn(Sentry, 'init').mockImplementationOnce(_.noop)
    SentryErrorReporter.init(dsn, environment)
    const configured = init.mock.calls[0][0]?.beforeSend
    if (!configured) throw new Error('beforeSend was not configured')
    beforeSend = configured
  })

  test.each([401, 403, 404, 409, 422, 500, 503])(
    'keeps reported HTTP %i errors regardless of the runtime class name',
    (status) => {
      const apiError = new ApiError('private response', {}, status)
      for (const name of ['ApiError', 'u', 'e']) {
        apiError.name = name
        const event = { ...errorEvent, message: apiError.message }
        expect(beforeSend(event, { originalException: apiError })).toBe(event)
        expect(event.message).toBe(`API request failed (HTTP ${status})`)
      }
    },
  )

  test.each([
    'Failed to fetch',
    'Load failed',
    'NetworkError when attempting to fetch resource.',
  ])('groups GET network failures without dropping events: %s', (message) => {
    for (const endpoint of ['/fragments/1', '/signs/KUR']) {
      const event = { ...errorEvent, extra: { method: 'GET', endpoint } }
      expect(
        beforeSend(event, { originalException: new TypeError(message) }),
      ).toMatchObject({
        fingerprint: ['api-get-network-error'],
        extra: { endpoint },
      })
    }
  })

  test.each([
    ['POST', 'Failed to fetch'],
    ['PUT', 'Load failed'],
    ['GET', 'Failed to fetch dynamically imported module'],
    ['GET', 'Cannot read properties of undefined'],
  ])('preserves normal grouping for %s %s', (method, message) => {
    const event = { ...errorEvent, extra: { method, endpoint: '/test' } }
    expect(
      beforeSend(event, { originalException: new TypeError(message) }),
    ).toEqual({
      ...errorEvent,
      extra: { method, endpoint: '/test' },
    })
  })

  test.each([
    new ApiError('Failed to fetch', {}, 503),
    new Error('Failed to fetch'),
  ])(
    'keeps the existing fingerprint for GET failures other than browser TypeErrors (%p)',
    (originalException: Error): void => {
      const event = {
        ...errorEvent,
        extra: { method: 'GET', endpoint: '/fragments/query?private' },
        fingerprint: ['existing'],
      }
      expect(beforeSend(event, { originalException })).toMatchObject({
        extra: { endpoint: '/fragments/query' },
        fingerprint: ['existing'],
      })
    },
  )

  test('redacts converter input from API context and request breadcrumbs', () => {
    const endpoint = '/signs/transliteration/unpublished%20line'
    const redacted = '/signs/transliteration/[redacted]'
    const event = { ...errorEvent, extra: { endpoint } }
    expect(
      beforeSend(event, {
        originalException: new ApiError('Unavailable', {}, 503),
      }),
    ).toMatchObject({
      extra: { endpoint: redacted },
    })
    const beforeBreadcrumb = init.mock.calls[0][0]?.beforeBreadcrumb
    expect(
      beforeBreadcrumb?.(
        { category: 'fetch', data: { url: 'https://example.org' + endpoint } },
        {},
      ),
    ).toMatchObject({
      data: { url: 'https://example.org' + redacted },
    })
    expect(beforeBreadcrumb?.({ category: 'ui.click' }, {})).toEqual({
      category: 'ui.click',
    })
  })

  test('redacts converter URLs embedded in network errors and messages', () => {
    const url = 'https://example.org/signs/transliteration/private%20draft'
    const message = `Network error for ${url}`
    const expected =
      'Network error for https://example.org/signs/transliteration/[redacted]'
    const event = {
      ...errorEvent,
      message,
      exception: {
        values: [{ type: 'TypeError', value: message }, { type: 'Error' }],
      },
      extra: { endpoint: url, method: 'GET' },
    }
    const result = beforeSend(event, {
      originalException: new TypeError(message),
    })
    expect(result).toBe(event)
    expect(event.message).toBe(expected)
    expect(event.exception.values[0].value).toBe(expected)
    expect(JSON.stringify(result)).not.toContain('private')
    const beforeBreadcrumb = init.mock.calls[0][0]?.beforeBreadcrumb
    expect(beforeBreadcrumb?.({ message }, {})).toEqual({ message: expected })
  })

  test('removes Library query values from requests, navigation and API metadata', () => {
    const endpoint = '/fragments/query?transliteration=private&lemmas=draft'
    const queryStringField = 'query_string'
    const page = 'https://example.org/library?query=private#draft'
    const event = {
      ...errorEvent,
      extra: { endpoint, method: 'GET', status: 503 },
      request: {
        url: page,
        [queryStringField]: 'query=private',
        headers: { Referer: page, Host: 'example.org' },
      },
    }
    expect(
      beforeSend(event, {
        originalException: new ApiError('Unavailable', {}, 503),
      }),
    ).toEqual({
      ...errorEvent,
      extra: { endpoint: '/fragments/query', method: 'GET', status: 503 },
      request: {
        url: 'https://example.org/library',
        headers: {
          Referer: 'https://example.org/library',
          Host: 'example.org',
        },
      },
    })
    const beforeBreadcrumb = init.mock.calls[0][0]?.beforeBreadcrumb
    expect(
      beforeBreadcrumb?.(
        {
          category: 'fetch',
          data: {
            url: endpoint,
            'http.query': 'private',
            'http.fragment': 'draft',
            status: 503,
            method: 'GET',
          },
        },
        {},
      ),
    ).toEqual({
      category: 'fetch',
      data: { url: '/fragments/query', status: 503, method: 'GET' },
    })
    expect(
      beforeBreadcrumb?.(
        {
          category: 'navigation',
          data: { from: page, to: '/library#private' },
        },
        {},
      ),
    ).toEqual({
      category: 'navigation',
      data: { from: 'https://example.org/library', to: '/library' },
    })
  })

  test.each([new ApiError('unpublished', {}, 409), undefined])(
    'redacts API errors reaching Sentry through global handlers (%p)',
    (originalException) => {
      const event = {
        ...errorEvent,
        message: 'unpublished',
        request: { data: 'unpublished' },
        exception: {
          values: [
            { type: 'Error', value: 'unpublished cause' },
            {
              type: 'ApiError',
              value: 'unpublished',
              stacktrace: { frames: [{ lineno: 12 }] },
            },
          ],
        },
      }
      const result = beforeSend(event, { originalException })
      expect(JSON.stringify(result)).not.toContain('unpublished')
      expect(event.message).toBe(
        originalException
          ? 'API request failed (HTTP 409)'
          : 'API request failed',
      )
      expect(event.exception.values[1].stacktrace?.frames).toEqual([
        { lineno: 12 },
      ])
    },
  )

  test('Ignores AbortError', () => {
    const abortError = new Error('msg')
    abortError.name = 'AbortError'
    expect(beforeSend(errorEvent, { originalException: abortError })).toBeNull()
  })

  test('Does not ignore other errors', () => {
    expect(beforeSend(errorEvent, { originalException: error })).toBe(
      errorEvent,
    )
  })
})
