import * as Sentry from '@sentry/react'
import { ErrorReporter } from 'ErrorReporterContext'
import { isAbortError } from 'common/utils/abortError'

function redactTransliteration(url: string): string {
  return url.replace(
    /\/signs\/transliteration\/.*/,
    '/signs/transliteration/[redacted]',
  )
}

class SentryErrorReporter implements ErrorReporter {
  static init(dsn: string, environment: string): void {
    Sentry.init({
      dsn,
      environment,
      beforeBreadcrumb(crumb) {
        if (typeof crumb.data?.url === 'string') {
          crumb.data.url = redactTransliteration(crumb.data.url)
        }
        return crumb
      },
      beforeSend(event, hint) {
        const original = hint?.originalException
        if (isAbortError(original)) return null

        // Keep individual failed reads, but group network outages across call sites.
        const endpoint = event.extra?.endpoint
        if (typeof endpoint === 'string' && event.extra) {
          event.extra.endpoint = redactTransliteration(endpoint)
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
