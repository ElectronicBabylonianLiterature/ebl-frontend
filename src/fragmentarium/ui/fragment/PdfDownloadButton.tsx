import React from 'react'
import { Fragment } from 'fragmentarium/domain/fragment'
import WordService from 'dictionary/application/WordService'
import ExportButton from 'common/ui/ExportButton'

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
  return (
    <ExportButton
      format="PDF"
      load={async () => {
        const { pdfExport } =
          await import('fragmentarium/ui/fragment/PdfExport')
        return async (container) => {
          const doc = await pdfExport(fragment, wordService, container)
          return () => doc.save(`${fragment.number}.pdf`)
        }
      }}
    >
      {children}
    </ExportButton>
  )
}
