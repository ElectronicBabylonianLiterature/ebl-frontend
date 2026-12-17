import applicationScopes from 'auth/applicationScopes.json'

export const basicGuestPermissions: readonly string[] = [
  applicationScopes.readWords,
  applicationScopes.readFragments,
  applicationScopes.readBibliography,
  applicationScopes.readTexts,
]

export type DecodedAccessToken = {
  scope?: string
  aud: string
  permissions?: string[] | null
}

function getScopeClaim(decoded: DecodedAccessToken): readonly string[] {
  return typeof decoded.scope === 'string'
    ? decoded.scope.split(' ').filter(Boolean)
    : []
}

function hasNoPermissionClaims(decoded: DecodedAccessToken): boolean {
  return (
    !Array.isArray(decoded.permissions) && getScopeClaim(decoded).length === 0
  )
}

export function getAccessTokenPermissions(
  decoded: DecodedAccessToken,
): readonly string[] {
  if (hasNoPermissionClaims(decoded)) {
    return basicGuestPermissions
  }
  const permissions = Array.isArray(decoded.permissions)
    ? decoded.permissions
    : []
  return [...new Set([...permissions, ...getScopeClaim(decoded)])]
}
