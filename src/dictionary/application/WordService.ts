import Word from 'dictionary/domain/Word'
import WordRepository from 'dictionary/infrastructure/WordRepository'
import _ from 'lodash'
import { stringify } from 'common/utils/queryString'

export interface WordQuery {
  word?: string
  meaning?: string
  root?: string
  vowelClass?: Array<string>
  origin?: Array<string>
}

// The CDA Addenda are part of the CDA: a search of the CDA also finds the words that
// only the Addenda have (origin CDA_ADDENDA, e.g. qaltu I).
const ORIGIN_GROUPS: Readonly<Record<string, readonly string[]>> = {
  CDA: ['CDA', 'CDA_ADDENDA'],
}

export function expandOrigins(
  origin?: readonly string[],
): string[] | undefined {
  return (
    origin && _.uniq(origin.flatMap((value) => ORIGIN_GROUPS[value] ?? [value]))
  )
}

class WordService {
  private readonly wordRepository: WordRepository

  constructor(wordRepository: WordRepository) {
    this.wordRepository = wordRepository
  }

  find(id: string, signal?: AbortSignal): Promise<Word> {
    return this.wordRepository.find(id, signal)
  }

  findAll(ids: string[], signal?: AbortSignal): Promise<readonly Word[]> {
    return this.wordRepository.findAll(ids, signal)
  }

  search(query: WordQuery, signal?: AbortSignal): Promise<Word[]> {
    return this.wordRepository.search(
      stringify(
        { ...query, origin: expandOrigins(query.origin) },
        { skipEmptyString: true, arrayFormat: 'none' },
      ),
      signal,
    )
  }

  searchLemma(lemma: string, signal?: AbortSignal): Promise<readonly Word[]> {
    return _.isEmpty(lemma)
      ? Promise.resolve([])
      : this.wordRepository.searchLemma(lemma, signal)
  }

  update(word: Word): Promise<Word> {
    return this.wordRepository.update(word)
  }

  createProperNoun(lemma: string, namedEntityTag: string): Promise<Word> {
    return this.wordRepository.createProperNoun(lemma, namedEntityTag)
  }

  correctProperNoun(
    id: string,
    expectedLemma: string,
    lemma: string,
  ): Promise<Word> {
    return this.wordRepository.correctProperNoun(id, expectedLemma, lemma)
  }

  listAllWords(signal?: AbortSignal): Promise<string[]> {
    return this.wordRepository.listAllWords(signal)
  }
}

export default WordService
