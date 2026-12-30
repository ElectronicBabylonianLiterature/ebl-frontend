import Word from 'dictionary/domain/Word'
import WordRepository from 'dictionary/infrastructure/WordRepository'
import _ from 'lodash'
import { stringifyWordQuery } from 'dictionary/application/wordQueryUrl'
import { WordQuery } from 'dictionary/domain/wordQuery'
import {
  NominalPatterns,
  WordSearchResult,
} from 'dictionary/domain/wordSearchResult'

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

  search(
    query: WordQuery,
    offset = 0,
    signal?: AbortSignal,
  ): Promise<WordSearchResult> {
    return this.wordRepository.search(stringifyWordQuery(query, offset), signal)
  }

  nominalPatterns(signal?: AbortSignal): Promise<NominalPatterns> {
    return this.wordRepository.nominalPatterns(signal)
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
