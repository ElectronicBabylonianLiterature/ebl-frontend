import { createContext } from 'react'
import { ApiError } from 'http/ApiClient'

export const SignImageAccess = createContext<(() => void) | null>(null)

export function accessDenied(error: unknown): boolean {
  return (
    error instanceof ApiError && (error.status === 401 || error.status === 403)
  )
}
