import { useEffect, useRef } from 'react'
import { MesZlCitation } from 'signs/ui/display/useMesZlLocationState'

export const mesZlRootClass = 'SignPage__meszl'

export function citationHref(reference: HTMLAnchorElement): string {
  return `${reference.pathname}${reference.search}`
}

export function citationIndex(reference: HTMLAnchorElement): number | null {
  const root = reference.closest(`.${mesZlRootClass}`)
  return root
    ? Array.from(root.querySelectorAll('a.MesZl__reference')).indexOf(reference)
    : null
}

function findCitation(
  root: HTMLElement,
  citation: MesZlCitation,
): HTMLAnchorElement | null {
  const link =
    root.querySelectorAll<HTMLAnchorElement>('a.MesZl__reference')[
      citation.index
    ]
  return link &&
    citationHref(link) === citation.href &&
    link.closest(`.MesZl--${citation.chapter}`)
    ? link
    : null
}

function toCitation(
  chapter: MesZlCitation['chapter'] | undefined,
  index: number | undefined,
  href: string | undefined,
): MesZlCitation | null {
  return chapter === undefined || index === undefined || href === undefined
    ? null
    : { chapter, index, href }
}

function isFocusFree(root: HTMLElement): boolean {
  const focused = document.activeElement
  return focused === null || focused.contains(root)
}

export default function useCitationFocus(
  root: HTMLElement | null,
  citation: MesZlCitation | null,
  locationKey: string,
): void {
  const handled = useRef<string | null>(null)
  const chapter = citation?.chapter
  const index = citation?.index
  const href = citation?.href
  useEffect(() => {
    const target = toCitation(chapter, index, href)
    if (root === null || target === null || handled.current === locationKey) {
      return
    }
    const focusCitation = (): boolean => {
      const link = findCitation(root, target)
      if (link === null) {
        return false
      }
      handled.current = locationKey
      if (isFocusFree(root)) {
        link.focus()
      }
      return true
    }
    if (focusCitation()) {
      return
    }
    const observer = new MutationObserver(() => {
      if (focusCitation()) {
        observer.disconnect()
      }
    })
    observer.observe(root, { childList: true, subtree: true })
    return (): void => observer.disconnect()
  }, [root, chapter, index, href, locationKey])
}
