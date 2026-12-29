import { ApiError } from 'http/ApiClient'

const accessDeniedStatuses = [401, 403]
const mediaRefreshStatuses = [...accessDeniedStatuses, 404, 409]

function hasStatus(
  error: unknown,
  statuses: readonly number[],
): error is ApiError {
  return (
    error instanceof ApiError &&
    error.status !== undefined &&
    statuses.includes(error.status)
  )
}

export function accessDenied(error: unknown): boolean {
  return hasStatus(error, accessDeniedStatuses)
}

export function requiresMediaRefresh(error?: Error | null): error is ApiError {
  return hasStatus(error, mediaRefreshStatuses)
}
