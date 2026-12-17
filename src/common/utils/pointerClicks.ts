interface ModifierKeys {
  readonly altKey: boolean
  readonly ctrlKey: boolean
  readonly metaKey: boolean
  readonly shiftKey: boolean
}

export function hasModifierKey(event: ModifierKeys): boolean {
  return [event.altKey, event.ctrlKey, event.metaKey, event.shiftKey].some(
    Boolean,
  )
}

export function isPlainLeftClick(
  event: ModifierKeys & { readonly button: number },
): boolean {
  return event.button === 0 && !hasModifierKey(event)
}
