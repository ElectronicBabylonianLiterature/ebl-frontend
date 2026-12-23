import type { AccessTokenProvider, ErrorCapturer } from 'http/ApiClient'
import { isAbortError } from 'common/utils/abortError'
import reportingUrl from 'common/errors/reportingUrl'

export default async function getAccessTokenWithRetry(
  auth: AccessTokenProvider,
  errorReporter: ErrorCapturer,
  path: string,
  attempt = 0,
): Promise<string> {
  try {
    return await auth.getAccessToken()
  } catch (error) {
    if (isAbortError(error)) throw error
    if (attempt < 1) {
      return getAccessTokenWithRetry(auth, errorReporter, path, attempt + 1)
    }
    const authError = error as Error & { __captured?: boolean }
    if (!authError.__captured) {
      authError.__captured = true
      errorReporter.captureException(authError, {
        event: 'auth_token_error',
        endpoint: reportingUrl(path),
        attempt,
        auth0Error: authError.message,
      })
    }
    throw authError
  }
}
