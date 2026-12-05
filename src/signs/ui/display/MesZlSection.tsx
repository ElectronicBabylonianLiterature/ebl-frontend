import React, { useLayoutEffect, useRef, useState } from 'react'
import { isPendingOrNonEmpty } from 'common/hooks/useRequestState'
import { MesZlKap2State } from 'signs/ui/display/useMesZlKap2'
import MesZlChapterTabs, {
  ChapterContent,
  chapterTabId,
} from 'signs/ui/display/MesZlChapterTabs'
import { MesZlChapter } from 'signs/ui/display/mesZlChapter'
import useFocusLossReport from 'signs/ui/display/useFocusLossReport'
import useMesZlLocationState from 'signs/ui/display/useMesZlLocationState'
import useCitationFocus, {
  mesZlRootClass,
} from 'signs/ui/display/useCitationFocus'

function SingleChapter({
  kap3,
  kap2,
  body,
  onRemovedWithFocus,
}: {
  kap3: string
  kap2: MesZlKap2State
  body: React.MutableRefObject<HTMLDivElement | null>
  onRemovedWithFocus: () => void
}): JSX.Element {
  const container = useFocusLossReport(onRemovedWithFocus)
  return (
    <div
      className="SignPage__meszl-body"
      ref={(element): void => {
        container.current = element
        body.current = element
      }}
      tabIndex={-1}
      role="region"
      aria-label="MesZL"
    >
      <ChapterContent
        chapter={kap3 ? 'kap3' : 'kap2'}
        kap3={kap3}
        kap2={kap2}
      />
    </div>
  )
}

export default function MesZlSection({
  kap3,
  kap2,
}: {
  kap3: string
  kap2: MesZlKap2State
}): JSX.Element | null {
  const showKap2 = isPendingOrNonEmpty(kap2)
  const { chapter, citation, locationKey, remember } = useMesZlLocationState()
  const [activeChapter, setActiveChapter] = useState<MesZlChapter>(
    chapter ?? 'kap3',
  )
  const [root, setRoot] = useState<HTMLDivElement | null>(null)
  useCitationFocus(root, citation, locationKey)
  const body = useRef<HTMLDivElement | null>(null)
  const focusLost = useRef(false)
  const onRemovedWithFocus = useRef(() => {
    focusLost.current = true
  }).current
  useLayoutEffect(() => {
    if (focusLost.current) {
      focusLost.current = false
      const target =
        body.current ?? document.getElementById(chapterTabId(activeChapter))
      target?.focus()
    }
  })
  if (!kap3 && !showKap2) {
    return null
  }
  return (
    <div className={mesZlRootClass} ref={setRoot}>
      {kap3 && showKap2 ? (
        <MesZlChapterTabs
          kap3={kap3}
          kap2={kap2}
          activeChapter={activeChapter}
          onSelect={(selected): void => {
            setActiveChapter(selected)
            remember({ mesZlChapter: selected })
          }}
          onRemovedWithFocus={onRemovedWithFocus}
        />
      ) : (
        <SingleChapter
          kap3={kap3}
          kap2={kap2}
          body={body}
          onRemovedWithFocus={onRemovedWithFocus}
        />
      )}
    </div>
  )
}
