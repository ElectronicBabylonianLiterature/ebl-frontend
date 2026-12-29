import * as Sentry from '@sentry/react'
import _ from 'lodash'
import SentryErrorReporter from 'common/errors/SentryErrorReporter'
import { createApiClientTestContext, path } from 'http/ApiClient.testSupport'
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

test('keeps the sanitized report when the original API failure also reaches a global handler', async () => {
  init.mockImplementationOnce(_.noop)
  SentryErrorReporter.init(dsn, environment)
  const beforeSend = init.mock.calls[0][0]?.beforeSend
  if (!beforeSend) throw new Error('beforeSend was not configured')
  const { apiClient, errorReporter } = createApiClientTestContext()
  fetchMock.mockResponseOnce(JSON.stringify({ description: 'private' }), {
    status: 503,
  })
  const original = await apiClient
    .fetchJson(path, false)
    .catch((failure: Error) => failure)
  expect(original).toMatchObject({ message: 'private', status: 503 })
  const [[reported]] = errorReporter.captureException.mock.calls
  const event = { type: undefined }
  expect(beforeSend(event, { originalException: reported })).toBe(event)
  expect(beforeSend(event, { originalException: original })).toBeNull()
})

test('Error reporting', () => {
  const info = { componentStack: 'Error happened!' }
  sentryErrorReporter.captureException(error, info)
  expect(setExtra).toHaveBeenCalledWith('componentStack', 'Error happened!')
  expect(Sentry.captureException).toHaveBeenCalledWith(error)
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
