import React, { useState } from 'react'
import { Dropdown } from 'react-bootstrap'
import { saveAs } from 'file-saver'
import Spinner from 'common/ui/Spinner'
import ErrorAlert from 'common/errors/ErrorAlert'
import type { Document } from 'docx'
import usePromiseEffect from 'common/hooks/usePromiseEffect'
import { createAbortError } from 'common/utils/abortError'
import { applyWhenNotAborted } from 'common/utils/applyWhenCurrent'
import { FragmentWordExportContext } from 'fragmentarium/ui/fragment/Download'
import { CorpusWordExportContext } from 'corpus/ui/Download'

type Props = {
  context: CorpusWordExportContext | FragmentWordExportContext
  baseFileName: string
  children: JSX.Element | string
  getWordDoc: (jQueryRef: JQuery) => Promise<Document>
}

export default function WordDownloadButton({
  context,
  baseFileName,
  children,
  getWordDoc,
}: Props): JSX.Element {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [runDownload] = usePromiseEffect()

  const handleClick = (event: React.MouseEvent<HTMLElement>) => {
    event.preventDefault()

    setIsLoading(true)
    setError(null)

    runDownload((signal) =>
      applyWhenNotAborted(
        async () => {
          const [{ default: $ }, { Packer }] = await Promise.all([
            import('jquery'),
            import('docx'),
          ])
          if (signal.aborted) throw createAbortError(signal)
          const doc = await getWordDoc.call(context, $('#jQueryContainer'))
          return Packer.toBlob(doc)
        },
        signal,
        {
          onSuccess: (blob) => {
            saveAs(blob, `${baseFileName}.docx`)
            setIsLoading(false)
          },
          onError: (downloadError) => {
            setError(downloadError)
            setIsLoading(false)
          },
        },
      ),
    )
  }

  return (
    <>
      <Dropdown.Item as="button" onClick={handleClick}>
        {isLoading ? <Spinner /> : children}
      </Dropdown.Item>
      <ErrorAlert error={error} />
      <div id="jQueryContainer" style={{ display: 'none' }}></div>
    </>
  )
}
