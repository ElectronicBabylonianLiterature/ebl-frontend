import React, {
  createContext,
  PropsWithChildren,
  useRef,
  useState,
} from 'react'
import { EditionFields } from 'fragmentarium/application/FragmentService'
import type Reference from 'bibliography/domain/Reference'
import type { Colophon } from 'fragmentarium/domain/Colophon'

interface MetadataDraft {
  references?: readonly Reference[]
  colophon?: Partial<Colophon>
}

export const EditionDraftContext = createContext<{
  metadata?: React.MutableRefObject<MetadataDraft>
  draft: EditionFields
  remember?: (fields: EditionFields) => void
}>({ draft: {} })

export default function EditionDraft({
  children,
}: PropsWithChildren): JSX.Element {
  const metadata = useRef<MetadataDraft>({})
  const [draft, remember] = useState<EditionFields>({})
  return (
    <EditionDraftContext.Provider value={{ draft, remember, metadata }}>
      {children}
    </EditionDraftContext.Provider>
  )
}
