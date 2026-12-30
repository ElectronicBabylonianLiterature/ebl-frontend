import ApiClient from 'http/ApiClient'
import Word from 'dictionary/domain/Word'
import {
  NominalPatterns,
  WordSearchResult,
} from 'dictionary/domain/wordSearchResult'
import { createAbortError } from 'common/utils/abortError'

class WordRepository {
  private readonly apiClient: ApiClient

  constructor(apiClient: ApiClient) {
    this.apiClient = apiClient
  }

  find(id: string, signal?: AbortSignal): Promise<Word> {
    return this.apiClient.fetchJson(
      `/words/${encodeURIComponent(id)}`,
      false,
      signal,
    )
  }

  async findAll(
    lemmas: readonly string[],
    signal?: AbortSignal,
  ): Promise<readonly Word[]> {
    const ids = [...new Set(lemmas)]
    if (signal?.aborted) throw createAbortError(signal)
    if (ids.length === 0) {
      return []
    }
    const path = `/words?lemmas=${encodeURIComponent(ids.join(','))}`
    if (
      ids.length <= 200 &&
      path.length <= 1500 &&
      ids.every((id) => !id.includes(','))
    ) {
      return this.apiClient.fetchJson(path, false, signal)
    }

    const words: Word[] = []
    const plainIds = ids.filter((id) => !id.includes(','))
    const commaIds = ids.filter((id) => id.includes(','))
    let offset = 0
    while (offset < plainIds.length) {
      let end = offset + 1
      while (
        end < plainIds.length &&
        end - offset < 100 &&
        `/words?lemmas=${encodeURIComponent(plainIds.slice(offset, end + 1).join(','))}`
          .length <= 1500
      ) {
        end += 1
      }
      const chunk = plainIds.slice(offset, end)
      const batch = await this.apiClient.fetchJson<readonly Word[]>(
        `/words?lemmas=${encodeURIComponent(chunk.join(','))}`,
        false,
        signal,
      )
      if (signal?.aborted) throw createAbortError(signal)
      words.push(...batch)
      offset = end
    }
    for (let start = 0; start < commaIds.length; start += 100) {
      const batch = await this.apiClient.postJson<readonly Word[]>(
        '/words/batch',
        { ids: commaIds.slice(start, start + 100) },
        false,
      )
      if (signal?.aborted) throw createAbortError(signal)
      words.push(...batch)
    }
    return words
  }

  correctProperNoun(
    id: string,
    expectedLemma: string,
    lemma: string,
  ): Promise<Word> {
    return this.apiClient.postJson('/words/correct-proper-noun', {
      id,
      expectedLemma,
      lemma,
    })
  }

  search(query: string, signal?: AbortSignal): Promise<WordSearchResult> {
    return this.apiClient.fetchJson(`/words/search?${query}`, false, signal)
  }

  nominalPatterns(signal?: AbortSignal): Promise<NominalPatterns> {
    return this.apiClient.fetchJson('/words/nominal-patterns', false, signal)
  }

  searchLemma(lemma: string, signal?: AbortSignal): Promise<readonly Word[]> {
    return this.apiClient.fetchJson(
      `/words?lemma=${encodeURIComponent(lemma)}`,
      false,
      signal,
    )
  }

  listAllWords(signal?: AbortSignal): Promise<string[]> {
    return this.apiClient.fetchJson(`/words/all`, false, signal)
  }

  async update(word: Word): Promise<Word> {
    const savedWord = await this.apiClient.postJson<Word | null>(
      `/words/${encodeURIComponent(word._id)}?returnWord=true`,
      word,
    )
    return savedWord ?? this.find(word._id)
  }

  createProperNoun(lemma: string, namedEntityTag: string): Promise<Word> {
    return this.apiClient.postJson(`/words/create-proper-noun`, {
      lemma,
      namedEntityTags: [namedEntityTag],
    })
  }
}

export default WordRepository
