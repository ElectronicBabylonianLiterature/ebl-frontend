import React from 'react'
import { saveAs } from 'file-saver'
import type { Document } from 'docx'
import ExportButton from 'common/ui/ExportButton'
import { createAbortError } from 'common/utils/abortError'

type Props = {
  baseFileName: string
  children: React.ReactNode
  loadWordExport: () => Promise<(container: JQuery) => Promise<Document>>
}

export default function WordDownloadButton({
  baseFileName,
  children,
  loadWordExport,
}: Props): JSX.Element {
  return (
    <ExportButton
      format="Word"
      load={async () => {
        const [{ Packer }, generate] = await Promise.all([
          import('docx'),
          loadWordExport(),
        ])
        return async (container, signal) => {
          const doc = await generate(container)
          if (signal.aborted) throw createAbortError(signal)
          const blob = await Packer.toBlob(doc)
          return () => saveAs(blob, `${baseFileName}.docx`)
        }
      }}
    >
      {children}
    </ExportButton>
  )
}
