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

type Refresh = (chapter: ChapterId, automatic: boolean) => void
const RefreshContext = React.createContext<Refresh | null>(null)

export function CorpusSearchRecovery({
  textService,
  focusSummaryOnLoad,
  children,
}: React.PropsWithChildren<{
  textService: TextService
  focusSummaryOnLoad: React.MutableRefObject<boolean>
}>): JSX.Element {
  const attempted = useRef(false)
  const [revision, setRevision] = useState(0)
  const refresh = useCallback<Refresh>(
    (chapter, automatic) => {
      if (automatic && attempted.current) return
      attempted.current = true
      if (!automatic) focusSummaryOnLoad.current = true
      textService.invalidateChapterDisplayCache(chapter)
      setRevision((value) => value + 1)
    },
    [focusSummaryOnLoad, textService],
  )
  return (
    <RefreshContext.Provider value={refresh}>
      <React.Fragment key={revision}>{children}</React.Fragment>
    </RefreshContext.Provider>
  )
}

export function RefreshCorpusMatches({
  chapterId,
  automatic = true,
}: {
  chapterId: ChapterId
  automatic?: boolean
}): JSX.Element | null {
  const refresh = useContext(RefreshContext)
  const active = useContext(DataLoadingContext)
  useEffect(() => {
    if (active && automatic) refresh?.(chapterId, true)
  }, [active, automatic, chapterId, refresh])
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
