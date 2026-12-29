import * as Sentry from '@sentry/react'
import { ErrorReporter } from 'ErrorReporterContext'
import { isAbortError } from 'common/utils/abortError'
import reportingUrl, { redactTransliteration } from 'common/errors/reportingUrl'
import { ApiError, apiFailureMessage, isReportedApiError } from 'http/ApiClient'

type ReportEvent = Parameters<
  NonNullable<Sentry.BrowserOptions['beforeSend']>
>[0]

function redactRequest(request: ReportEvent['request']): void {
  if (!request) return
  if (request.url) request.url = reportingUrl(request.url)
  delete request.query_string
  delete request.data
  const headers = request.headers
  if (!headers) return
  for (const key of Object.keys(headers)) {
    if (key.toLowerCase() === 'referer')
      headers[key] = reportingUrl(headers[key])
  }
}

function redactApiFailure(event: ReportEvent, original: unknown): void {
  const exceptions = event.exception?.values ?? []
  const apiError = original instanceof ApiError
  const message =
    apiError || exceptions.some((item) => item.type === 'ApiError')
      ? apiFailureMessage(apiError ? original.status : undefined)
      : undefined
  if (event.message)
    event.message = message ?? redactTransliteration(event.message)
  for (const item of exceptions) {
    if (item.value) item.value = message ?? redactTransliteration(item.value)
  }
}

const beforeBreadcrumb: NonNullable<
  Sentry.BrowserOptions['beforeBreadcrumb']
> = (crumb) => {
  if (crumb.message) crumb.message = redactTransliteration(crumb.message)
  if (!crumb.data) return crumb
  for (const key of ['url', 'from', 'to']) {
    const value = crumb.data[key]
    if (typeof value === 'string') crumb.data[key] = reportingUrl(value)
  }
  delete crumb.data['http.query']
  delete crumb.data['http.fragment']
  return crumb
}

class SentryErrorReporter implements ErrorReporter {
  static init(dsn: string, environment: string): void {
    Sentry.init({
      dsn,
      environment,
      beforeBreadcrumb,
      beforeSend(event, hint) {
        const original = hint?.originalException
        if (isAbortError(original) || isReportedApiError(original)) return null

        redactRequest(event.request)
        redactApiFailure(event, original)
        const endpoint = event.extra?.endpoint
        if (typeof endpoint === 'string' && event.extra) {
          event.extra.endpoint = reportingUrl(endpoint)
          if (
            event.extra.method === 'GET' &&
            original instanceof TypeError &&
            [
              'Failed to fetch',
              'Load failed',
              'NetworkError when attempting to fetch resource.',
            ].includes(original.message)
          ) {
            event.fingerprint = ['api-get-network-error']
          }
        }
        return event
      },
    })
  }

  captureException(error: Error, errorInfo = {}): void {
    if (isReportedApiError(error)) return
    Sentry.withScope((scope) => {
      Object.keys(errorInfo).forEach((key) => {
        scope.setExtra(key, errorInfo[key])
      })
      Sentry.captureException(error)
    })
  }

  showReportDialog(): void {
    Sentry.showReportDialog()
  }

  setUser(id: string, username: string, eblName: string): void {
    Sentry.configureScope((scope) => {
      scope.setUser({ id, username, eblName })
    })
  }

  clearScope(): void {
    Sentry.configureScope((scope) => {
      scope.clear()
    })
  }
}

export default SentryErrorReporter
