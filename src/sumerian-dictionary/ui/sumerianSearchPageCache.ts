import { Session } from 'auth/Session'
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

const pages = new Map<string, SumerianSearchPageState>()
let pagesSession: Session | null = null

function pagesFor(session: Session): Map<string, SumerianSearchPageState> {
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
  return pagesFor(session).get(submission)
}

export function keepSearchPage(
  session: Session,
  submission: string,
  page: SumerianSearchPageState,
): void {
  const sessionPages = pagesFor(session)
  sessionPages.delete(submission)
  sessionPages.set(submission, page)
  if (sessionPages.size > sumerianSearchPageCacheSize) {
    sessionPages.delete(sessionPages.keys().next().value as string)
  }
}
