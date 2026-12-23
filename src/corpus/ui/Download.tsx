import React, { useEffect, useState } from 'react'
import { ChapterDisplay } from 'corpus/domain/chapter'
import WordService from 'dictionary/application/WordService'
import WordDownloadButton from 'common/ui/WordDownloadButton'
import Download from 'common/ui/Download'
import TextService from 'corpus/application/TextService'
import { useRowsContext } from 'corpus/ui/RowsContext'
import { useTranslationContext } from 'corpus/ui/TranslationContext'

type DowndloadChapterProps = {
  chapter: ChapterDisplay
  wordService: WordService
  textService: TextService
}

export default function DownloadChapter({
  chapter,
  wordService,
  textService,
}: DowndloadChapterProps): JSX.Element {
  const baseFileName = chapter.uniqueIdentifier
  const [json, setJson] = useState<string>()
  const [atf, setAtf] = useState<string>()
  const pdfDownloadButton = <span key="pdfDownloadButton"></span>
  const rowsContext = useRowsContext(chapter.lines.length, true, true, true)
  const translationContext = useTranslationContext()
  const wordDownloadButton = (
    <WordDownloadButton
      baseFileName={baseFileName}
      loadWordExport={async () => {
        const { wordExport } = await import('corpus/ui/WordExport')
        return (container) =>
          wordExport(
            chapter,
            { wordService, textService, rowsContext, translationContext },
            container,
          )
      }}
      key="wordDownload"
    >
      Download as Word
    </WordDownloadButton>
  )
  useEffect(() => {
    const jsonUrl = URL.createObjectURL(
      new Blob([JSON.stringify(chapter, null, 2)], {
        type: 'application/json',
      }),
    )
    setJson(jsonUrl)

    const atfUrl = URL.createObjectURL(
      new Blob([chapter.atf], {
        type: 'text/plain',
      }),
    )
    setAtf(atfUrl)

    return (): void => {
      URL.revokeObjectURL(atfUrl)
      URL.revokeObjectURL(jsonUrl)
    }
  }, [chapter])
  return (
    <Download
      baseFileName={baseFileName}
      pdfDownloadButton={pdfDownloadButton}
      wordDownloadButton={wordDownloadButton}
      atfUrl={atf}
      jsonUrl={json}
    />
  )
}
