import React, { createContext, PropsWithChildren, useState } from 'react'
import { EditionFields } from 'fragmentarium/application/FragmentService'

export const EditionDraftContext = createContext<{
  draft: EditionFields
  remember?: (fields: EditionFields) => void
}>({ draft: {} })

export default function EditionDraft({
  children,
}: PropsWithChildren): JSX.Element {
  const [draft, remember] = useState<EditionFields>({})
  return (
    <EditionDraftContext.Provider value={{ draft, remember }}>
      {children}
    </EditionDraftContext.Provider>
  )
}
