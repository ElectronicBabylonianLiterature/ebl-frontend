import DictionaryWord from 'dictionary/domain/Word'
import Annotation from 'fragmentarium/domain/annotation'
import Folio from 'fragmentarium/domain/Folio'
import { Fragment } from 'fragmentarium/domain/fragment'
import _ from 'lodash'
import Lemma from 'transliteration/domain/Lemma'
import Lemmatization, {
  UniqueLemma,
} from 'transliteration/domain/Lemmatization'
import { Text } from 'transliteration/domain/text'
import LemmatizationFactory from 'fragmentarium/application/LemmatizationFactory'
import { LineToVecRanking } from 'fragmentarium/domain/lineToVecRanking'
import BibliographyEntry from 'bibliography/domain/BibliographyEntry'
import { FolioPagerData, FragmentPagerData } from 'fragmentarium/domain/pager'
import Word from 'dictionary/domain/Word'
import { FragmentQuery } from 'query/FragmentQuery'
import { FragmentAfoRegisterQueryResult, QueryResult } from 'query/QueryResult'
import { LemmaSuggestions } from 'fragmentarium/ui/fragment/lemma-annotation/LemmaAnnotation'
import { ProvenanceRecord } from 'fragmentarium/domain/Provenance'
import {
  CorpusAttestations,
  FragmentStatistics,
  ThumbnailBlob,
  ThumbnailSize,
} from 'fragmentarium/application/fragmentServicePorts'
import {
  latestQueryCacheKey,
  queryKey,
  thumbnailKey,
} from 'fragmentarium/application/fragmentCacheKeys'
import {
  fetchProvenance,
  fetchProvenanceChildren,
  fetchProvenances,
} from 'fragmentarium/application/fragmentProvenance'
import { FragmentServiceBase } from 'fragmentarium/application/fragmentServiceBase'
import { prefetchFrom } from 'fragmentarium/application/fragmentPrefetch'
import findAbortableFragment from 'fragmentarium/application/findAbortableFragment'
import findFragmentExistence from 'fragmentarium/application/fragmentExistence'

export * from 'fragmentarium/application/fragmentServicePorts'

export class FragmentService extends FragmentServiceBase {
  statistics(signal?: AbortSignal): Promise<FragmentStatistics> {
    return this.fragmentRepository.statistics(signal)
  }

  lineToVecRanking(
    number: string,
    signal?: AbortSignal,
  ): Promise<LineToVecRanking> {
    return this.fragmentRepository.lineToVecRanking(number, signal)
  }

  find(
    number: string,
    lines?: readonly number[],
    excludeLines?: boolean,
    signal?: AbortSignal,
  ): Promise<Fragment> {
    return findAbortableFragment(
      { number, lines, excludeLines, signal },
      {
        cache: this.cache,
        requests: this.fragmentRequests,
        limiter: this.fragmentFetchLimiter,
        repository: this.fragmentRepository,
        injectReferences: (fragment) => this.injectReferences(fragment),
      },
    )
  }

  isInFragmentarium(number: string, signal?: AbortSignal): Promise<boolean> {
    return findFragmentExistence(this.fragmentRepository, number, signal)
  }

  fetchGenres(signal?: AbortSignal): Promise<string[][]> {
    return this.fragmentRepository.fetchGenres(signal)
  }

  fetchProvenances(): Promise<readonly ProvenanceRecord[]> {
    return fetchProvenances(this.fragmentRepository, this.cache)
  }

  fetchProvenance(id: string): Promise<ProvenanceRecord> {
    return fetchProvenance(this.fragmentRepository, this.cache, id)
  }

  fetchProvenanceChildren(id: string): Promise<readonly ProvenanceRecord[]> {
    return fetchProvenanceChildren(this.fragmentRepository, this.cache, id)
  }

  fetchPeriods(signal?: AbortSignal): Promise<string[]> {
    return this.fragmentRepository.fetchPeriods(signal)
  }

  fetchColophonNames(query: string): Promise<string[]> {
    return this.fragmentRepository.fetchColophonNames(query)
  }

  listAllFragments(): Promise<string[]> {
    return this.fragmentRepository.listAllFragments()
  }

  findInCorpus(
    number: string,
    signal?: AbortSignal,
  ): Promise<CorpusAttestations> {
    return this.fragmentRepository.findInCorpus(number, signal)
  }

  findFolio(folio: Folio, signal?: AbortSignal): Promise<Blob> {
    return this.imageRepository.findFolio(folio, signal)
  }

  findImage(fileName: string): Promise<Blob> {
    return this.imageRepository.find(fileName)
  }

  findPhoto(fragment: Fragment, signal?: AbortSignal): Promise<Blob> {
    if (fragment.hasPhoto) {
      return this.imageRepository.findPhoto(fragment.number, signal)
    } else {
      throw Error(`Fragment ${fragment.number} doesn't have a Photo`)
    }
  }

  findThumbnail(
    fragment: Fragment,
    size: ThumbnailSize,
  ): Promise<ThumbnailBlob> {
    return this.cache.thumbnail(thumbnailKey(fragment.number, size), () =>
      this.thumbnailFetchLimiter.run(() =>
        this.imageRepository.findThumbnail(fragment.number, size),
      ),
    )
  }

  folioPager(
    folio: Folio,
    fragmentNumber: string,
    signal?: AbortSignal,
  ): Promise<FolioPagerData> {
    return this.fragmentRepository.folioPager(folio, fragmentNumber, signal)
  }

  fragmentPager(
    fragmentNumber: string,
    signal?: AbortSignal,
  ): Promise<FragmentPagerData> {
    return this.fragmentRepository.fragmentPager(fragmentNumber, signal)
  }

  searchLemma(lemma: string): Promise<readonly Word[]> {
    return _.isEmpty(lemma)
      ? Promise.resolve([])
      : this.wordRepository.searchLemma(lemma)
  }

  searchBibliography(query: string): Promise<readonly BibliographyEntry[]> {
    return this.bibliographyService.search(query)
  }

  findAnnotations(
    number: string,
    signal?: AbortSignal,
  ): Promise<readonly Annotation[]> {
    return this.fragmentRepository.findAnnotations(number, false, signal)
  }

  generateAnnotations(number: string): Promise<readonly Annotation[]> {
    return this.fragmentRepository.findAnnotations(number, true)
  }

  createLemmatization(text: Text): Promise<Lemmatization> {
    return new LemmatizationFactory(
      this,
      this.wordRepository,
    ).createLemmatization(text)
  }

  findSuggestions(
    value: string,
    isNormalized: boolean,
  ): Promise<ReadonlyArray<UniqueLemma>> {
    return this.fragmentRepository
      .findLemmas(value, isNormalized)
      .then((lemmas: DictionaryWord[][]) =>
        lemmas.map((complexLemma: DictionaryWord[]) =>
          complexLemma.map((word: DictionaryWord) => new Lemma(word)),
        ),
      )
  }

  query(
    fragmentQuery: FragmentQuery,
    signal?: AbortSignal,
  ): Promise<QueryResult> {
    return this.prefetchFrom(
      this.cache.queryResult(
        queryKey(fragmentQuery),
        (requestSignal) =>
          this.fragmentRepository.query(fragmentQuery, requestSignal),
        signal,
      ),
    )
  }

  queryLatest(): Promise<QueryResult> {
    return this.prefetchFrom(
      this.cache.queryResult(latestQueryCacheKey, () =>
        this.fragmentRepository.queryLatest(),
      ),
    )
  }

  queryByTraditionalReferences(
    traditionalReferences: string[],
  ): Promise<FragmentAfoRegisterQueryResult> {
    return this.fragmentRepository.queryByTraditionalReferences(
      traditionalReferences,
    )
  }

  collectLemmaSuggestions(number: string): Promise<LemmaSuggestions> {
    return this.fragmentRepository.collectLemmaSuggestions(number)
  }

  private prefetchFrom(
    queryResultRequest: Promise<QueryResult>,
  ): Promise<QueryResult> {
    return prefetchFrom(this.cache, queryResultRequest)
  }
}

export default FragmentService
