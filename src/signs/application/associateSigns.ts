import { createAbortError } from 'common/utils/abortError'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import { AnnotationTokenType } from 'fragmentarium/domain/annotation'
import type Sign from 'signs/domain/Sign'
import type { SignQuery } from 'signs/domain/Sign'

type Rows = ReadonlyArray<ReadonlyArray<AnnotationToken>>
export type SignResults = Map<string, Sign | null>
const maxConcurrentLookups = 4

function queryFor(token: AnnotationToken) {
  return { value: token.name.toLowerCase(), subIndex: token.subIndex }
}

function collectReadings(rows: Rows) {
  const pending = new Map<string, AnnotationToken>()
  const keys = new Map<AnnotationToken, string>()
  for (const token of rows.flat()) {
    if (!token.couldCorrespondingSignExist() || token.hasSign) continue
    const key = JSON.stringify(queryFor(token))
    keys.set(token, key)
    if (!pending.has(key) || token.type === AnnotationTokenType.HasSign)
      pending.set(key, token)
  }
  return { pending, keys }
}

type SignSearch = (query: SignQuery, signal?: AbortSignal) => Promise<Sign[]>

async function resolveReading(
  key: string,
  token: AnnotationToken,
  {
    results,
    search,
    signal,
  }: { results: SignResults; search: SignSearch; signal?: AbortSignal },
): Promise<void> {
  const cached = results.get(key)
  const sign =
    cached === undefined ? (await search(queryFor(token), signal))[0] : cached
  if (signal?.aborted) return
  if (!sign && token.type === AnnotationTokenType.HasSign) {
    results.delete(key)
    throw new Error(
      `Reading '${token.name}' with subIndex '${token.subIndex}' has no corresponding Sign.`,
    )
  }
  results.set(key, sign ?? null)
}

export async function associateSigns(
  rows: Rows,
  search: SignSearch,
  signal?: AbortSignal,
  results: SignResults = new Map(),
): Promise<Rows> {
  const { pending, keys } = collectReadings(rows)
  const queue = pending.entries()
  let failure: Error | undefined
  const run = async (): Promise<void> => {
    for (const [key, token] of queue) {
      if (signal?.aborted) return
      try {
        await resolveReading(key, token, { results, search, signal })
      } catch (error) {
        failure ??= error as Error
      }
    }
  }
  await Promise.all(Array.from({ length: maxConcurrentLookups }, run))
  if (signal?.aborted) throw createAbortError(signal)
  if (failure) throw failure
  return rows.map((line) =>
    line.map((token) => {
      const key = keys.get(token)
      const sign = key && results.get(key)
      return sign ? token.attachSign(sign) : token
    }),
  )
}
