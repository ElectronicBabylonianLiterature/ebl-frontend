import { useCallback, useEffect, useMemo, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'
import { useHistory } from 'router/compat'
import useActiveSection from 'common/hooks/useActiveSection'
import {
  EntryNavSection,
  getEntryAnchorIds,
  getEntrySectionByAnchor,
} from 'common/ui/entry-page/entryNavSections'
import {
  scrollToSection,
  useEntrySectionState,
} from 'common/ui/entry-page/useEntrySectionState'
import { decodeUriComponentSafely } from 'common/utils/decodeUriComponentSafely'

export function hashSectionId(hash: string): string | null {
  return decodeUriComponentSafely(hash.replace(/^#/, '')) || null
}

export interface EntryPageNavigation {
  readonly openSections: Readonly<Record<string, boolean>>
  readonly toggleSection: (id: string) => void
  readonly activeId: string | null
  readonly selectedId: string | null
  readonly navigateToSection: (id: string) => void
}

export default function useEntryPageNavigation(
  topId: string,
  navSections: readonly EntryNavSection[],
): EntryPageNavigation {
  const sectionIds = useMemo(
    () => navSections.map((section) => section.id),
    [navSections],
  )
  const anchorIds = useMemo(
    () => getEntryAnchorIds(topId, navSections),
    [topId, navSections],
  )
  const sectionByAnchor = useMemo(
    () => getEntrySectionByAnchor(navSections),
    [navSections],
  )
  const { openSections, toggleSection, openSection } =
    useEntrySectionState(sectionIds)
  const { activeId, selectActiveSection } = useActiveSection(anchorIds)
  const history = useHistory()
  const location = useLocation()
  const selectedId = useMemo(
    () => hashSectionId(location.hash),
    [location.hash],
  )

  const navigationType = useNavigationType()
  const handledLocation = useRef<string | null>(null)
  const handledHash = useRef<string | null>(null)
  const cancelScroll = useRef<() => void>(() => undefined)
  useEffect(() => {
    const pendingScroll = cancelScroll
    return (): void => pendingScroll.current()
  }, [location.key, location.hash])
  useEffect(() => {
    if (!selectedId) {
      handledLocation.current = null
      return
    }
    const locationKey = `${location.key}${location.hash}`
    if (handledLocation.current === locationKey) {
      return
    }
    if (navigationType === 'REPLACE' && handledHash.current === location.hash) {
      handledLocation.current = locationKey
      return
    }
    const sectionId = sectionByAnchor[selectedId]
    if (sectionId || selectedId === topId) {
      handledLocation.current = locationKey
      handledHash.current = location.hash
    }
    if (sectionId) {
      openSection(sectionId)
    }
    selectActiveSection(selectedId)
    cancelScroll.current()
    cancelScroll.current = scrollToSection(selectedId)
  }, [
    location.key,
    location.hash,
    navigationType,
    selectedId,
    topId,
    sectionByAnchor,
    openSection,
    selectActiveSection,
  ])

  const navigateToSection = useCallback(
    (id: string): void => {
      history.push({
        pathname: location.pathname,
        search: location.search,
        hash: `#${id}`,
      })
    },
    [history, location.pathname, location.search],
  )

  return {
    openSections,
    toggleSection,
    activeId,
    selectedId,
    navigateToSection,
  }
}
