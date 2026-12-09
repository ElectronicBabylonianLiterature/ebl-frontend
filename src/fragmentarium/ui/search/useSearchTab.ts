import { SyntheticEvent, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useHistory } from 'router/compat'

export default function useSearchTab(activeTab: string): {
  selectedTab: 'library' | 'corpus'
  selectTab: (key: string | null, event?: SyntheticEvent<unknown>) => void
} {
  const location = useLocation()
  const history = useHistory()
  const selectedTab =
    (location.hash || `#${activeTab}`).toLowerCase() === '#corpus'
      ? 'corpus'
      : 'library'
  const keyboardTabList = useRef<Element | null>(null)
  useEffect(() => {
    const list = keyboardTabList.current
    if (list?.contains(document.activeElement)) {
      list
        .querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')
        ?.focus()
    }
    keyboardTabList.current = null
  }, [selectedTab])

  const selectTab = (
    key: string | null,
    event?: SyntheticEvent<unknown>,
  ): void => {
    if (key && key !== selectedTab) {
      if (event?.type === 'keydown' && event.target instanceof Element) {
        keyboardTabList.current = event.target.closest('[role="tablist"]')
      }
      history.push({
        pathname: location.pathname,
        search: location.search,
        hash: `#${key}`,
      })
    }
  }
  return { selectedTab, selectTab }
}
