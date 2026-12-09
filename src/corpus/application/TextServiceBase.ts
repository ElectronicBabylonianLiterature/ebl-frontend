import { CacheEntry } from 'common/utils/cache'
import getOrFetchAbortableCachedValue, {
  AbortableRequest,
} from 'common/utils/getOrFetchAbortableCachedValue'
import { chapterDisplayCacheEntryLifetimeInMilliseconds } from 'corpus/application/textServiceConstants'
import { stringify } from 'common/utils/queryString'

import { DictionaryLineDisplay } from 'corpus/domain/chapter'
import { ChapterId } from 'transliteration/domain/chapter-id'
import { ExtantLines } from 'corpus/domain/extant-lines'
import { Manuscript } from 'corpus/domain/manuscript'

import SiglumAndTransliteration from 'corpus/domain/SiglumAndTransliteration'
import { Text } from 'corpus/domain/text'
import {
  fromDictionaryLineDto,
  fromDto,
  fromManuscriptDto,
} from 'corpus/application/dtos'
import { CorpusQuery } from 'query/CorpusQuery'
import { CorpusQueryResult } from 'query/QueryResult'
import { ChapterSlugs, TextSlugs } from 'router/sitemapConfig'

import { createChapterUrl } from 'corpus/application/chapterUrls'

import TextServiceCore from 'corpus/application/TextServiceCore'

import { defaultCacheScope } from 'corpus/application/textServiceConstants'

export class TextServiceBase extends TextServiceCore {
  private readonly queryResults = new Map<
    string,
    CacheEntry<CorpusQueryResult>
  >()
  private readonly queryRequests = new Map<
    string,
    AbortableRequest<CorpusQueryResult>
  >()

  findColophons(
    id: ChapterId,
    signal?: AbortSignal,
  ): Promise<SiglumAndTransliteration[]> {
    return this.fetchSiglaAndTransliterations(id, 'colophons', signal)
  }

  findUnplacedLines(
    id: ChapterId,
    signal?: AbortSignal,
  ): Promise<SiglumAndTransliteration[]> {
    return this.fetchSiglaAndTransliterations(id, 'unplaced_lines', signal)
  }

  findExtantLines(id: ChapterId, signal?: AbortSignal): Promise<ExtantLines> {
    return this.apiClient.fetchJson<ExtantLines>(
      `${createChapterUrl(id)}/extant_lines`,
      false,
      signal,
    )
  }

  findManuscripts(id: ChapterId, signal?: AbortSignal): Promise<Manuscript[]> {
    return Promise.all([
      this.loadProvenances(),
      this.apiClient.fetchJson<unknown[]>(
        `${createChapterUrl(id)}/manuscripts`,
        false,
        signal,
      ),
    ]).then(([, manuscripts]) => manuscripts.map(fromManuscriptDto))
  }

  list(): Promise<Text[]> {
    this.clearCachesWhenScopeChanges()

    if (!this.cachedTexts) {
      const request = this.apiClient
        .fetchJson<unknown[]>('/texts', false)
        .then((dtos) => dtos.map(fromDto))
        .catch((error) => {
          if (this.cachedTexts === request) {
            this.cachedTexts = null
          }
          throw error
        })
      this.cachedTexts = request
    }
    return this.cachedTexts
  }

  searchLemma(
    lemmaId: string,
    genre: string | null | undefined = null,
    signal?: AbortSignal,
  ): Promise<DictionaryLineDisplay[]> {
    return this.apiClient
      .fetchJson<unknown[]>(
        `/lemmasearch?${stringify({
          lemma: lemmaId,
          genre: genre,
        })}`,
        false,
        signal,
      )
      .then((dtos) => dtos.map(fromDictionaryLineDto))
  }

  query(query: CorpusQuery, signal?: AbortSignal): Promise<CorpusQueryResult> {
    this.clearCachesWhenScopeChanges()
    const key = stringify(query)
    return getOrFetchAbortableCachedValue({
      cache: this.queryResults,
      requests: this.queryRequests,
      key,
      maximumCacheSize: 25,
      cacheEntryLifetimeInMilliseconds:
        chapterDisplayCacheEntryLifetimeInMilliseconds,
      signal,
      fetchValue: (requestSignal) =>
        this.apiClient.fetchJson<CorpusQueryResult>(
          `/corpus/query?${key}`,
          false,
          requestSignal,
        ),
    })
  }

  listAllTexts(): Promise<TextSlugs> {
    return this.apiClient.fetchJson<TextSlugs>('/corpus/texts/all', false)
  }

  listAllChapters(): Promise<ChapterSlugs> {
    return this.apiClient.fetchJson<ChapterSlugs>('/corpus/chapters/all', false)
  }

  private clearQueryResults(): void {
    this.queryResults.clear()
    this.queryRequests.clear()
  }

  protected clearAllCaches(): void {
    this.clearQueryResults()
    this.cachedTexts = null
    this.cachedChapterDisplays.clear()
    this.cachedChapterDisplayRequests.clear()
  }

  protected invalidateChapterDisplayCache(id: ChapterId): void {
    this.clearCachesWhenScopeChanges()
    this.clearQueryResults()
    const chapterPrefix = this.createChapterDisplayCachePrefix(id)
    const cacheKeys = new Set([
      ...this.cachedChapterDisplays.keys(),
      ...this.cachedChapterDisplayRequests.keys(),
    ])

    for (const cacheKey of cacheKeys) {
      if (cacheKey.startsWith(chapterPrefix)) {
        this.cachedChapterDisplays.delete(cacheKey)
        this.cachedChapterDisplayRequests.delete(cacheKey)
      }
    }
  }

  protected clearCachesWhenScopeChanges(): void {
    const nextScope = this.resolveCacheScope()

    if (this.cacheScope === null) {
      this.cacheScope = nextScope
      return
    }

    if (this.cacheScope !== nextScope) {
      this.cacheScope = nextScope
      this.clearAllCaches()
    }
  }

  protected resolveCacheScope(): string {
    try {
      return this.getCacheScope()
    } catch {
      return defaultCacheScope
    }
  }

  private createChapterDisplayCachePrefix(id: ChapterId): string {
    return `${createChapterUrl(id)}?`
  }

  protected createChapterDisplayCacheKey(
    id: ChapterId,
    lines: readonly number[],
    variants: readonly number[],
  ): string {
    return `${this.createChapterDisplayCachePrefix(id)}${stringify({ lines, variants })}`
  }
}

export default TextServiceBase
