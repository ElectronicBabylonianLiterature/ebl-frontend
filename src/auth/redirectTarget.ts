export function getCurrentTarget(): string {
  const { pathname, search, hash } = window.location
  return `${pathname}${search}${hash}`
}

export function toSameOriginTarget(target: string | undefined): string {
  const fallback = window.location.pathname
  if (!target) {
    return fallback
  }
  const url = new URL(target, window.location.origin)
  return url.origin === window.location.origin
    ? `${url.pathname}${url.search}${url.hash}`
    : fallback
}
