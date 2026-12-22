import React from 'react'
import Spinner from 'common/ui/Spinner'
import { decodeUriComponentOrNull } from 'common/utils/decodeUriComponentSafely'
import type MarkupService from 'markup/application/MarkupService'
import type SumerianDictionaryService from 'sumerian-dictionary/application/SumerianDictionaryService'
import {
  inSumerianDictionarySection,
  SumerianDictionaryAccess,
} from 'sumerian-dictionary/ui/SumerianDictionaryAccess'
import SumerianEntryNotFound from 'sumerian-dictionary/ui/SumerianEntryNotFound'

const SumerianDictionarySearchPage = React.lazy(
  () => import('sumerian-dictionary/ui/SumerianDictionarySearchPage'),
)
const SumerianWordDisplay = React.lazy(
  () => import('sumerian-dictionary/ui/SumerianWordDisplay'),
)

export function SumerianDictionarySearchScreen({
  sumerianDictionaryService,
}: {
  sumerianDictionaryService: SumerianDictionaryService
}): JSX.Element {
  return (
    <SumerianDictionaryAccess>
      <React.Suspense fallback={<Spinner />}>
        <SumerianDictionarySearchPage
          sumerianDictionaryService={sumerianDictionaryService}
        />
      </React.Suspense>
    </SumerianDictionaryAccess>
  )
}

export function SumerianWordScreen({
  encodedId,
  sumerianDictionaryService,
  markupService,
}: {
  encodedId: string
  sumerianDictionaryService: SumerianDictionaryService
  markupService: MarkupService
}): JSX.Element {
  const id = decodeUriComponentOrNull(encodedId)
  return (
    <SumerianDictionaryAccess frame={inSumerianDictionarySection}>
      {id === null ? (
        inSumerianDictionarySection(<SumerianEntryNotFound id={encodedId} />)
      ) : (
        <React.Suspense fallback={<Spinner />}>
          <SumerianWordDisplay
            id={id}
            sumerianDictionaryService={sumerianDictionaryService}
            markupService={markupService}
          />
        </React.Suspense>
      )}
    </SumerianDictionaryAccess>
  )
}
