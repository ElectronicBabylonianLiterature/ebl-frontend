import React, { useState } from 'react'
import { Fragment } from 'fragmentarium/domain/fragment'
import WordService from 'dictionary/application/WordService'
import { Dropdown } from 'react-bootstrap'
import Spinner from 'common/ui/Spinner'
import ErrorAlert from 'common/errors/ErrorAlert'
import usePromiseEffect from 'common/hooks/usePromiseEffect'
import { createAbortError } from 'common/utils/abortError'
import { applyWhenNotAborted } from 'common/utils/applyWhenCurrent'

type Props = {
  children: React.ReactNode
  fragment: Fragment
  wordService: WordService
}

export default function PdfDownloadButton({
  fragment,
  wordService,
  children,
}: Props): JSX.Element {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [runDownload] = usePromiseEffect()

  const handleClick = (event) => {
    setIsLoading(true)
    setError(null)

    runDownload((signal) =>
      applyWhenNotAborted(
        async () => {
          const [{ pdfExport }, { default: $ }] = await Promise.all([
            import('fragmentarium/ui/fragment/PdfExport'),
            import('jquery'),
          ])
          if (signal.aborted) throw createAbortError(signal)
          return pdfExport(fragment, wordService, $('#jQueryContainer'))
        },
        signal,
        {
          onSuccess: (doc) => {
            doc.save(fragment.number + '.pdf')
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
      <Dropdown.Item onClick={handleClick}>
        {isLoading ? <Spinner /> : children}
      </Dropdown.Item>
      <ErrorAlert error={error} />
      <div id="jQueryContainer" style={{ display: 'none' }}></div>
    </>
  )
}
