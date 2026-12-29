import { ApiError } from 'http/ApiClient'
import { accessDenied, requiresMediaRefresh } from 'http/mediaErrors'

it.each([401, 403])(
  'denies sign image access and refreshes media on %i',
  (status: number): void => {
    const error = new ApiError('Access changed', {}, status)
    expect(accessDenied(error)).toBe(true)
    expect(requiresMediaRefresh(error)).toBe(true)
  },
)

it.each([404, 409])(
  'refreshes media without denying sign image access on %i',
  (status: number): void => {
    const error = new ApiError('Photo changed', {}, status)
    expect(accessDenied(error)).toBe(false)
    expect(requiresMediaRefresh(error)).toBe(true)
  },
)

it.each([
  new ApiError('Unavailable', {}, 503),
  new ApiError('No status', {}),
  Object.assign(new Error('Unrelated'), { status: 403 }),
  null,
  undefined,
])(
  'leaves other failures to the caller (%p)',
  (error: Error | null | undefined): void => {
    expect(accessDenied(error)).toBe(false)
    expect(requiresMediaRefresh(error)).toBe(false)
  },
)
