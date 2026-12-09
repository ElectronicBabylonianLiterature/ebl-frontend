import decode from 'jwt-decode'
import MemorySession, { Session } from 'auth/Session'
import applicationScopes from 'auth/applicationScopes.json'

const BASIC_GUEST_PERMISSIONS = [
  applicationScopes.readWords,
  applicationScopes.readFragments,
  applicationScopes.readBibliography,
  applicationScopes.readTexts,
]

type DecodedAccessToken = {
  scope?: string
  sub?: string
  exp?: number
  aud: string
  permissions?: string[] | null
}

function getTokenSession({ permissions, scope }: DecodedAccessToken): Session {
  const scopes =
    typeof scope === 'string' ? scope.split(/\s+/).filter(Boolean) : []
  const claims = Array.isArray(permissions)
    ? permissions.filter((permission) => typeof permission === 'string')
    : undefined
  // The UI historically prefers permissions. API access also includes OAuth scopes.
  const uiScopes = claims ?? (scopes.length ? scopes : BASIC_GUEST_PERMISSIONS)
  return new MemorySession(uiScopes, [...scopes, ...(claims ?? [])])
}

export function readTokenSession(
  token: string,
  subject?: string,
): { session: Session; expiresAt?: number } {
  const claims = decode<DecodedAccessToken>(token)
  if (subject && claims.sub && claims.sub !== subject)
    throw new Error('Authentication identity changed. Please log in again.')
  const expiresAt = claims.exp === undefined ? undefined : claims.exp * 1000
  if (
    expiresAt !== undefined &&
    (!Number.isFinite(expiresAt) || expiresAt <= Date.now())
  ) {
    throw new Error('Authentication expired. Please log in again.')
  }
  return {
    session: getTokenSession(claims),
    expiresAt,
  }
}
