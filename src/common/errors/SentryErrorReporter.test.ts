import * as Sentry from '@sentry/react'
import _ from 'lodash'
import SentryErrorReporter from 'common/errors/SentryErrorReporter'
import { ApiError } from 'http/ApiClient'
import Chance from 'chance'

const chance = new Chance('SentryErrorReporter')
const sentryErrorReporter = new SentryErrorReporter()
const dsn = 'http://example.com/sentry'
const environment = 'test'
let setExtra: jest.SpyInstance
let setUser: jest.SpyInstance
let clear: jest.SpyInstance
let error: Error
let init: jest.SpyInstance<void, Parameters<typeof Sentry.init>>
let showReportDialog: jest.SpyInstance<
  void,
  Parameters<typeof Sentry.showReportDialog>
>

beforeEach(async () => {
  setExtra = jest.spyOn(Sentry.Scope.prototype, 'setExtra')
  setUser = jest.spyOn(Sentry.Scope.prototype, 'setUser')
  clear = jest.spyOn(Sentry.Scope.prototype, 'clear')
  jest
    .spyOn(Sentry, 'configureScope')
    .mockImplementationOnce((callback) => callback(new Sentry.Scope()))
  error = new Error(chance.sentence())
  init = jest.spyOn(Sentry, 'init')
  showReportDialog = jest.spyOn(Sentry, 'showReportDialog')
  jest
    .spyOn(Sentry, 'captureException')
    .mockImplementationOnce((exception) => exception.message)
})

test('Initialization', () => {
  init.mockImplementationOnce(_.noop)
  SentryErrorReporter.init(dsn, environment)
  expect(Sentry.init).toHaveBeenCalledWith({
    dsn: dsn,
    environment: environment,
    beforeSend: expect.any(Function),
    beforeBreadcrumb: expect.any(Function),
  })
})

test('Error reporting', () => {
  const info = { componentStack: 'Error happened!' }
  sentryErrorReporter.captureException(error, info)
  expect(setExtra).toHaveBeenCalledWith('componentStack', 'Error happened!')
  expect(Sentry.captureException).toHaveBeenCalledWith(error)
})

describe('beforeSend', () => {
  type BeforeSend = NonNullable<Sentry.BrowserOptions['beforeSend']>
  const errorEvent: Parameters<BeforeSend>[0] = { type: undefined }
  let beforeSend: BeforeSend

  beforeEach(() => {
    init.mockImplementationOnce(_.noop)
    SentryErrorReporter.init(dsn, environment)
    const configured = init.mock.calls[0][0]?.beforeSend
    if (!configured) throw new Error('beforeSend was not configured')
    beforeSend = configured
  })

  test.each([401, 403, 404, 409, 422, 500, 503])(
    'keeps reported HTTP %i errors regardless of the runtime class name',
    (status) => {
      const apiError = new ApiError('msg', {}, status)
      for (const name of ['ApiError', 'u', 'e']) {
        apiError.name = name
        expect(beforeSend(errorEvent, { originalException: apiError })).toBe(
          errorEvent,
        )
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

test('Error reporting no info', () => {
  sentryErrorReporter.captureException(error)
  expect(setExtra).not.toHaveBeenCalled()
  expect(Sentry.captureException).toHaveBeenCalledWith(error)
})

test('Report dialog', () => {
  showReportDialog.mockImplementationOnce(_.noop)
  sentryErrorReporter.showReportDialog()
  expect(Sentry.showReportDialog).toHaveBeenCalled()
})

test('Capturing user', () => {
  const sub = 'auth0|1234'
  const username = 'test@example.com'
  const eblName = 'Test'
  sentryErrorReporter.setUser(sub, username, eblName)
  expect(setUser).toHaveBeenCalledWith({
    id: sub,
    username: username,
    eblName: eblName,
  })
})

test('Clear scope', () => {
  sentryErrorReporter.clearScope()
  expect(clear).toHaveBeenCalled()
})
