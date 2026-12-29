export default function focusIfUnfocused(element: HTMLElement | null): void {
  if (document.activeElement === document.body) element?.focus()
}
