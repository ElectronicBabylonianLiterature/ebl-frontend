import { AuthenticationService } from 'auth/Auth'

let uncacheableSession = 0

export default function getSearchCacheScope(
  auth: AuthenticationService,
): string {
  if (!auth.isAuthenticated()) return 'guest'

  try {
    const subject = auth.getUser().sub?.trim()
    if (subject)
      return (
        'authenticated:' +
        JSON.stringify([subject, auth.getSession().permissionKey])
      )
  } catch {
    // Incomplete authenticated sessions cannot safely share cached reads.
  }
  return `authenticated:uncacheable-session:${++uncacheableSession}`
}
