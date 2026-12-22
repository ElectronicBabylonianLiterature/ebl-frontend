export function decodeUriComponentOrNull(value: string): string | null {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

export function decodeUriComponentSafely(value: string): string {
  return decodeUriComponentOrNull(value) ?? value
}

export function decodeRouteParameter(parameter: string | undefined): string {
  return decodeUriComponentSafely(parameter ?? '')
}
