import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react'
import TextService from 'corpus/application/TextService'
import { DataLoadingContext } from 'http/withData'
import { ChapterId } from 'transliteration/domain/chapter-id'

export type ChapterRevisions = ReadonlyMap<string, number>

export function chapterKey({
  textId: { genre, category, index },
  name,
  stage,
}: ChapterId): string {
  return JSON.stringify([genre, category, index, stage, name])
}

type Refresh = (chapter: ChapterId, automatic: boolean) => void
const RefreshContext = React.createContext<Refresh | null>(null)

export function CorpusSearchRecovery({
  textService,
  focusSummaryOnLoad,
  children,
}: {
  children: (revisions: ChapterRevisions) => React.ReactNode
  textService: TextService
  focusSummaryOnLoad: React.MutableRefObject<boolean>
}): JSX.Element {
  const attempted = useRef(new Set<string>())
  const [revisions, setRevisions] = useState<ChapterRevisions>(() => new Map())
  const refresh = useCallback<Refresh>(
    (chapter, automatic) => {
      const key = chapterKey(chapter)
      if (automatic && attempted.current.has(key)) return
      attempted.current.add(key)
      if (!automatic) focusSummaryOnLoad.current = true
      textService.invalidateChapterDisplayCache(chapter)
      setRevisions((current) =>
        new Map(current).set(key, (current.get(key) ?? 0) + 1),
      )
    },
    [focusSummaryOnLoad, textService],
  )
  return (
    <RefreshContext.Provider value={refresh}>
      {children(revisions)}
    </RefreshContext.Provider>
  )
}

export function RefreshCorpusMatches({
  chapterId,
}: {
  chapterId: ChapterId
}): JSX.Element | null {
  const refresh = useContext(RefreshContext)
  const active = useContext(DataLoadingContext)
  useEffect(() => {
    if (active) refresh?.(chapterId, true)
  }, [active, chapterId, refresh])
  return refresh ? (
    <button
      type="button"
      className="btn btn-link p-0"
      onClick={() => refresh(chapterId, false)}
    >
      Refresh search results
    </button>
  ) : null
}
