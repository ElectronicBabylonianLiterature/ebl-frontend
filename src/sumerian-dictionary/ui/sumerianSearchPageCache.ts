import { Session } from 'auth/Session'
import { CacheEntry, getCachedValue, setCachedValue } from 'common/utils/cache'
import {
  SumerianSearchResult,
  SumerianWordSummary,
} from 'sumerian-dictionary/domain/SumerianWordSummary'

export interface SumerianSearchPageState {
  readonly firstPage: SumerianSearchResult
  readonly more: readonly SumerianWordSummary[]
  readonly offset: number
  readonly exhausted: boolean
  readonly scrollY: number
}

export const sumerianSearchPageCacheSize = 20
export const sumerianSearchPageLifetimeInMilliseconds = 5 * 60 * 1000

type SearchPages = Map<string, CacheEntry<SumerianSearchPageState>>

const pages: SearchPages = new Map()
let pagesSession: Session | null = null

function pagesFor(session: Session): SearchPages {
  if (session !== pagesSession) {
    pages.clear()
    pagesSession = session
  }
  return pages
}

export function findSearchPage(
  session: Session,
  submission: string,
): SumerianSearchPageState | undefined {
  return getCachedValue(pagesFor(session), submission) ?? undefined
}

export function keepSearchPage(
  session: Session,
  submission: string,
  page: SumerianSearchPageState,
): void {
  setCachedValue({
    cache: pagesFor(session),
    key: submission,
    value: page,
    maximumCacheSize: sumerianSearchPageCacheSize,
    cacheEntryLifetimeInMilliseconds: sumerianSearchPageLifetimeInMilliseconds,
  })
}
