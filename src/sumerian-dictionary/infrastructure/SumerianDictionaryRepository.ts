import ApiClient, { ApiError } from 'http/ApiClient'
import { stringify } from 'common/utils/queryString'
import { SumerianWord } from 'sumerian-dictionary/domain/SumerianWord'
import {
  SumerianDictionaryStatistics,
  SumerianSearchResult,
  SumerianWordQuery,
  SumerianWordSummary,
} from 'sumerian-dictionary/domain/SumerianWordSummary'
import {
  SumerianWordSummaryDto,
  toSumerianWord,
  toSumerianWordSummary,
} from 'sumerian-dictionary/infrastructure/sumerianWordDto'
import { assertSumerianWordDto } from 'sumerian-dictionary/infrastructure/sumerianWordDtoShape'

const basePath = '/sumerian-words'
const authenticate = true
const reservedIds: ReadonlySet<string> = new Set(['', 'all', 'statistics'])
export const notFoundStatus = 404

function rejectReservedId(id: string): Promise<never> {
  return Promise.reject(
    new ApiError(
      `No Sumerian dictionary entry has the id "${id}".`,
      {},
      notFoundStatus,
    ),
  )
}

export default class SumerianDictionaryRepository {
  private readonly apiClient: ApiClient

  constructor(apiClient: ApiClient) {
    this.apiClient = apiClient
  }

  find(id: string, signal?: AbortSignal): Promise<SumerianWord> {
    if (reservedIds.has(id.trim())) {
      return rejectReservedId(id)
    }
    return this.apiClient
      .fetchJson<unknown>(
        `${basePath}/${encodeURIComponent(id)}`,
        authenticate,
        signal,
      )
      .then((dto) => toSumerianWord(assertSumerianWordDto(dto)))
  }

  search(
    query: SumerianWordQuery,
    signal?: AbortSignal,
  ): Promise<SumerianSearchResult> {
    return this.apiClient
      .fetchJson<{
        total: number
        entries: readonly SumerianWordSummaryDto[]
      }>(
        `${basePath}?${stringify(query, { skipEmptyString: true })}`,
        authenticate,
        signal,
      )
      .then(({ total, entries }) => ({
        total,
        entries: entries.map(toSumerianWordSummary),
      }))
  }

  findSummaries(
    ids: readonly string[],
    signal?: AbortSignal,
  ): Promise<readonly SumerianWordSummary[]> {
    if (ids.length === 0) {
      return Promise.resolve([])
    }
    return this.apiClient
      .fetchJson<
        readonly SumerianWordSummaryDto[]
      >(`${basePath}?ids=${encodeURIComponent(ids.join(','))}`, authenticate, signal)
      .then((summaries) => summaries.map(toSumerianWordSummary))
  }

  statistics(signal?: AbortSignal): Promise<SumerianDictionaryStatistics> {
    return this.apiClient.fetchJson<SumerianDictionaryStatistics>(
      `${basePath}/statistics`,
      authenticate,
      signal,
    )
  }
}
