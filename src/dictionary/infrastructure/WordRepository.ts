import ApiClient from 'http/ApiClient'
import Word from 'dictionary/domain/Word'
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
    for (let offset = 0; offset < ids.length; offset += 100) {
      const batch = await this.apiClient.postJson<readonly Word[]>(
        '/words/batch',
        { ids: ids.slice(offset, offset + 100) },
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

  search(query: string, signal?: AbortSignal): Promise<Word[]> {
    return this.apiClient.fetchJson(
      `/words?query=${encodeURIComponent(query)}`,
      false,
      signal,
    )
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
    // A previous API release can still return 204.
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
