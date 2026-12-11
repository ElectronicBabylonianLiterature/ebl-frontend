import _ from 'lodash'
import { ApiError } from 'http/ApiClient'
import { Fragment } from 'fragmentarium/domain/fragment'
import EditableToken from 'fragmentarium/ui/fragment/linguistic-annotation/EditableToken'

export type LineLemmaAnnotations = Record<number, Record<number, string[]>>

export type SaveLemmaAnnotations = (
  annotations: LineLemmaAnnotations,
  onPersisted?: () => void,
) => Promise<Fragment>

export class LemmaSaveNeedsReload extends Error {
  constructor(
    message: string,
    readonly acknowledged = false,
  ) {
    super(message)
  }
}

export async function saveLemmaAnnotations(
  tokens: readonly EditableToken[],
  updateAnnotation: SaveLemmaAnnotations,
): Promise<Fragment> {
  const annotations: LineLemmaAnnotations = {}
  tokens.forEach(
    ({ lineIndex, indexInLine, newLemmas, isDirty, isConfirmed }) => {
      if (isDirty && isConfirmed) {
        _.setWith(
          annotations,
          [lineIndex, indexInLine],
          _.map(newLemmas, (option) => option.value),
          Object,
        )
      }
    },
  )
  let acknowledged = false
  try {
    return await updateAnnotation(annotations, () => {
      acknowledged = true
    })
  } catch (error) {
    if (acknowledged) {
      throw new LemmaSaveNeedsReload(
        'Lemmatization was saved, but refreshing failed. Reload the tablet before retrying.',
        true,
      )
    }
    if (error instanceof ApiError) {
      const status = error.status ?? 0
      if (status >= 400 && status < 500 && status !== 408) {
        throw error
      }
    }
    throw new LemmaSaveNeedsReload(
      'The lemmatization save could not be confirmed. Reload the tablet before retrying.',
    )
  }
}
