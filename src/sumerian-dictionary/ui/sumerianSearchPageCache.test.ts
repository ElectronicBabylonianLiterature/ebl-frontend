import MemorySession from 'auth/Session'
import {
  findSearchPage,
  keepSearchPage,
  sumerianSearchPageCacheSize,
  sumerianSearchPageLifetimeInMilliseconds,
  SumerianSearchPageState,
} from 'sumerian-dictionary/ui/sumerianSearchPageCache'

const session = new MemorySession(['read:sumerian-lex'])

function pageAt(scrollY: number): SumerianSearchPageState {
  return {
    firstPage: { total: 0, entries: [] },
    more: [],
    offset: 0,
    exhausted: false,
    scrollY,
  }
}

function keepPages(count: number): void {
  Array.from({ length: count }, (_, index) =>
    keepSearchPage(session, `entry-${index}`, pageAt(index)),
  )
}

it('keeps a page per history entry', () => {
  keepSearchPage(session, 'first', pageAt(10))
  keepSearchPage(session, 'second', pageAt(20))
  expect(findSearchPage(session, 'first')).toEqual(pageAt(10))
  expect(findSearchPage(session, 'second')).toEqual(pageAt(20))
})

it('drops the oldest history entry past the limit', () => {
  keepPages(sumerianSearchPageCacheSize + 1)
  expect(findSearchPage(session, 'entry-0')).toBeUndefined()
  expect(findSearchPage(session, 'entry-1')).toEqual(pageAt(1))
})

it('counts a kept entry again as the newest', () => {
  keepPages(sumerianSearchPageCacheSize)
  keepSearchPage(session, 'entry-0', pageAt(99))
  keepSearchPage(session, 'newest', pageAt(7))
  expect(findSearchPage(session, 'entry-0')).toEqual(pageAt(99))
  expect(findSearchPage(session, 'entry-1')).toBeUndefined()
})

it('forgets every page when the session changes', () => {
  keepSearchPage(session, 'first', pageAt(10))
  const signedOut = new MemorySession([])
  expect(findSearchPage(signedOut, 'first')).toBeUndefined()
  expect(findSearchPage(session, 'first')).toBeUndefined()
})

it('forgets a page after its lifetime', () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(1000)
  keepSearchPage(session, 'first', pageAt(10))
  now.mockReturnValue(999 + sumerianSearchPageLifetimeInMilliseconds)
  expect(findSearchPage(session, 'first')).toEqual(pageAt(10))
  now.mockReturnValue(1000 + sumerianSearchPageLifetimeInMilliseconds)
  expect(findSearchPage(session, 'first')).toBeUndefined()
  now.mockRestore()
})
