import _ from 'lodash'
import { AuthenticationService } from 'auth/Auth'
import { ErrorReporter } from 'ErrorReporterContext'
import { isAbortError } from 'common/utils/abortError'
import captureStackTrace from 'common/utils/captureStackTrace'
import reportingUrl from 'common/errors/reportingUrl'
import getAccessTokenWithRetry from 'http/getAccessTokenWithRetry'
import type { FetchJsonOptions } from 'http/JsonApiClient'

export type AccessTokenProvider = Pick<
  AuthenticationService,
  'getAccessToken' | 'isAuthenticated'
>

type Options = Omit<RequestInit, 'headers'> & {
  headers?: Record<string, string>
}

export type ErrorCapturer = Pick<ErrorReporter, 'captureException'>

export function apiUrl(path: string): string {
  return `${process.env.REACT_APP_DICTIONARY_API_URL}${path}`
}

async function deserializeJson(response: Response): Promise<unknown> {
  if (response.status === 204) {
    return null
  }
  if (response.status === 201) {
    const responseText = await response.text()
    return responseText.trim() ? JSON.parse(responseText) : null
  }
  return response.json()
}

function createOptions(body: unknown, method: string): Options {
  return {
    body: JSON.stringify(body),
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
    method: method,
  }
}
export class ApiError extends Error {
  readonly data: unknown
  readonly status?: number

  constructor(message: string, data: unknown, status?: number) {
    super(message)
    this.name = 'ApiError'
    this.data = data
    this.status = status
    captureStackTrace(this, this.constructor)
  }

  static async fromResponse(response: Response): Promise<ApiError> {
    return response
      .json()
      .then(
        (body) =>
          new ApiError(
            ApiError.bodyToMessage(body, response.statusText),
            body,
            response.status,
          ),
      )
      .catch(() => new ApiError(response.statusText, {}, response.status))
  }

  static bodyToMessage(
    body: { [key: string]: unknown },
    statusText: string,
  ): string {
    if (_.isString(body.description)) {
      return body.description
    } else if (body.description || body.title) {
      return ApiError.titleAndDescriptionToMessage(body, statusText)
    } else {
      return JSON.stringify(body)
    }
  }

  private static titleAndDescriptionToMessage(
    body: { [key: string]: unknown },
    statusText: string,
  ): string {
    const title = body.title || statusText
    const description = body.description
      ? ': ' + JSON.stringify(body.description)
      : ''
    return `${title}${description}`
  }
}

export function apiFailureMessage(status?: number): string {
  return status ? `API request failed (HTTP ${status})` : 'API request failed'
}

const reportedApiErrors = new WeakSet<ApiError>()

export function isReportedApiError(error: unknown): boolean {
  return error instanceof ApiError && reportedApiErrors.has(error)
}

function reportableError(error: Error): Error {
  return error instanceof ApiError
    ? new ApiError(apiFailureMessage(error.status), {}, error.status)
    : error
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}

function isUnreportedError(
  error: unknown,
  expectedStatus: FetchJsonOptions['expectedStatus'],
): boolean {
  return (
    isAbortError(error) ||
    (expectedStatus !== undefined &&
      error instanceof ApiError &&
      error.status === expectedStatus)
  )
}

export default class ApiClient {
  private readonly auth: AccessTokenProvider
  private readonly errorReporter: ErrorCapturer

  constructor(auth: AccessTokenProvider, errorReporter: ErrorCapturer) {
    this.auth = auth
    this.errorReporter = errorReporter
  }

  async createHeaders(
    authenticate: boolean,
    headers: Record<string, string>,
    path: string,
  ): Promise<Headers> {
    const defaultHeaders: Record<string, string> =
      authenticate || this.auth.isAuthenticated()
        ? {
            Authorization: `Bearer ${await getAccessTokenWithRetry(this.auth, this.errorReporter, path)}`,
          }
        : {}
    return new Headers({
      ...defaultHeaders,
      ...headers,
    })
  }

  private async fetch(
    path: string,
    authenticate: boolean,
    options: Options,
    signal?: AbortSignal,
    expectedStatus?: FetchJsonOptions['expectedStatus'],
  ): Promise<Response> {
    try {
      const headers = await this.createHeaders(
        authenticate,
        options.headers ?? {},
        path,
      )
      const response = await fetch(apiUrl(path), {
        ...options,
        headers,
        ...(signal ? { signal } : {}),
      })
      if (response.ok) {
        return response
      }
      throw await ApiError.fromResponse(response)
    } catch (error) {
      if (isUnreportedError(error, expectedStatus)) {
        throw error
      }
      const capturedError = error as Error & { __captured?: boolean }
      if (!capturedError.__captured && !isReportedApiError(error)) {
        const errorInfo: Record<string, unknown> = {
          endpoint: reportingUrl(path),
          method: options.method ?? 'GET',
        }
        if (error instanceof ApiError && error.status) {
          errorInfo.status = error.status
          if (error.status === 401 || error.status === 403) {
            errorInfo.authError = true
          }
        }
        this.errorReporter.captureException(
          reportableError(capturedError),
          errorInfo,
        )
        if (error instanceof ApiError) reportedApiErrors.add(error)
      }
      throw error
    }
  }

  fetchJson<T = unknown>(
    path: string,
    authenticate: boolean,
    signal?: AbortSignal,
    { expectedStatus, ...fetchOptions }: FetchJsonOptions = {},
  ): Promise<T> {
    return this.fetch(
      path,
      authenticate,
      fetchOptions,
      signal,
      expectedStatus,
    ).then((response) => response.json()) as Promise<T>
  }

  fetchBlob(
    path: string,
    authenticate: boolean,
    signal?: AbortSignal,
  ): Promise<Blob> {
    return this.fetch(path, authenticate, {}, signal).then((response) =>
      response.blob(),
    )
  }

  postJson<T = unknown>(
    path: string,
    body: unknown,
    authenticate = true,
    onHttpSuccess?: () => void,
  ): Promise<T> {
    return this.fetch(path, authenticate, createOptions(body, 'POST')).then(
      (response) => {
        onHttpSuccess?.()
        return deserializeJson(response)
      },
    ) as Promise<T>
  }

  putJson<T = unknown>(path: string, body: unknown): Promise<T> {
    return this.fetch(path, true, createOptions(body, 'PUT')).then(
      deserializeJson,
    ) as Promise<T>
  }
}
