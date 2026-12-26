import { Session } from 'auth/Session'
import { Crumb, SectionCrumb, TextCrumb } from 'common/ui/Breadcrumbs'
import { realiaIcon } from 'realia/ui/realiaIcon'

export const tabIds = [
  'date-converter',
  'list-of-kings',
  'genres',
  'dossiers',
  'signs',
  'dictionary',
  'references',
  'afo-register',
  'realia',
  'cuneiform-converter',
  'map',
] as const
export type TabId = (typeof tabIds)[number]

export type ContentLocation = {
  hash: string
  pathname: string
  search: string
}

export type ContentHistory = {
  push: (to: string) => void
}

export type ContentMatch = {
  params: Record<string, string>
  isExact: boolean
  path: string
  url: string
}

export const tabConfig = [
  { id: 'signs', title: 'Signs', icon: '𒀀' },
  { id: 'dictionary', title: 'Akkadian Dictionary', icon: 'Ꞌ' },
  { id: 'realia', title: 'Realia', icon: realiaIcon },
  { id: 'date-converter', title: 'Date Converter', icon: '⇌' },
  { id: 'list-of-kings', title: 'List of Kings', icon: '♔' },
  { id: 'genres', title: 'Genres', icon: '⊕' },
  { id: 'dossiers', title: 'Dossiers', icon: '⊟' },
  { id: 'references', title: 'References', icon: '※' },
  { id: 'afo-register', title: 'AfO-Register', icon: '⊞' },
  { id: 'cuneiform-converter', title: 'Cuneiform Converter', icon: '𒐕' },
  { id: 'map', title: 'Findspot Map', icon: '◈' },
] as const

/** Tools with a layout of their own: narrow screens get a list to choose the
 * tool from instead of the row of tabs. */
const toolLayouts: { readonly [tab in TabId]?: 'map' | 'search' } = {
  map: 'map',
  dictionary: 'search',
}

/** Shown beside the title in the search layout. */
const aboutUrls: { readonly [tab in TabId]?: string } = {
  dictionary: '/about/akkadian-dictionary',
}

export function getToolLayout(
  selectedTab?: TabId,
): 'map' | 'search' | undefined {
  return selectedTab && toolLayouts[selectedTab]
}

export function getAboutUrl(selectedTab?: TabId): string | undefined {
  return selectedTab && aboutUrls[selectedTab]
}

export function isTabVisible(tabId: string, session: Session): boolean {
  if (tabId === 'realia') {
    return session.isAllowedToReadRealia()
  }
  return true
}

export function getCurrentTab(selectedTab?: TabId) {
  return tabConfig.find((tab) => tab.id === selectedTab)
}

export function getDisplayTitle(selectedTab?: TabId): string {
  if (!selectedTab) {
    return 'Tools'
  }

  return getCurrentTab(selectedTab)?.title ?? 'Tools'
}

export function getToolsBreadcrumbs(
  displayTitle: string,
  selectedTab?: TabId,
): Crumb[] {
  if (!selectedTab) {
    return [new SectionCrumb('Tools')]
  }

  return [new SectionCrumb('Tools'), new TextCrumb(displayTitle)]
}
