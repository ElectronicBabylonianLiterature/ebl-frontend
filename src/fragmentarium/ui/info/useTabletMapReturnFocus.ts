import { useEffect, useRef, type MouseEvent } from 'react'
import {
  NavigationType,
  useLocation,
  useNavigationType,
} from 'react-router-dom'
import { hasModifierKey } from 'common/utils/pointerClicks'

let returnTarget: string | null = null

export default function useTabletMapReturnFocus(findspotId: number) {
  const { key, pathname, search } = useLocation()
  const navigationType = useNavigationType()
  const linkRef = useRef<HTMLAnchorElement>(null)
  const target = JSON.stringify([key, pathname, search, findspotId])

  useEffect(() => {
    if (navigationType !== NavigationType.Pop || returnTarget !== target) return
    returnTarget = null
    if (document.activeElement === document.body) linkRef.current?.focus()
  }, [navigationType, target])

  const rememberFocus = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (event.detail === 0 && !hasModifierKey(event) && !event.defaultPrevented)
      returnTarget = target
  }

  return { linkRef, rememberFocus }
}
