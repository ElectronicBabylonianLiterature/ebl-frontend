import { testDelegation, TestData } from 'test-support/utils'
import WordRepository from 'dictionary/infrastructure/WordRepository'
import ApiClient from 'http/ApiClient'

jest.mock('http/ApiClient')

const apiClient = new (ApiClient as jest.Mock<jest.Mocked<ApiClient>>)()
const wordRepository = new WordRepository(apiClient)
const wordId = '123+123'
const query = 'the king'
const word = {
  _id: wordId,
}
const resultStub = { pos: ['AJ'] }

const testData: TestData<WordRepository>[] = [
  new TestData(
    'find',
    [wordId],
    apiClient.fetchJson,
    resultStub,
    [`/words/${encodeURIComponent(wordId)}`, false, undefined],
    Promise.resolve(resultStub),
  ),
  new TestData(
    'findAll',
    [['hepû I', 'hepû II']],
    apiClient.fetchJson,
    [resultStub],
    [`/words?lemmas=${encodeURIComponent('hepû I,hepû II')}`, false, undefined],
    Promise.resolve([resultStub]),
  ),
  new TestData(
    'search',
    [query],
    apiClient.fetchJson,
    [resultStub],
    [`/words/search?${query}`, false, undefined],
    Promise.resolve([resultStub]),
  ),
  new TestData(
    'nominalPatterns',
    [],
    apiClient.fetchJson,
    resultStub,
    ['/words/nominal-patterns', false, undefined],
    Promise.resolve(resultStub),
  ),
  new TestData(
    'searchLemma',
    [query],
    apiClient.fetchJson,
    [resultStub],
    [`/words?lemma=${encodeURIComponent(query)}`, false, undefined],
    Promise.resolve([resultStub]),
  ),
  new TestData(
    'update',
    [word],
    apiClient.postJson,
    resultStub,
    [`/words/${encodeURIComponent(word._id)}?returnWord=true`, word],
    Promise.resolve(resultStub),
  ),
  new TestData(
    'createProperNoun',
    ['Shamash', 'DN'],
    apiClient.postJson,
    resultStub,
    [
      `/words/create-proper-noun`,
      { lemma: 'Shamash', namedEntityTags: ['DN'] },
    ],
    Promise.resolve(resultStub),
  ),
  new TestData(
    'listAllWords',
    [],
    apiClient.fetchJson,
    [word._id],
    ['/words/all', false, undefined],
    Promise.resolve([word._id]),
  ),
]
describe('test word repository', () => {
  testDelegation(wordRepository, testData)
})

test('reloads the word when the previous API returns no representation', async () => {
  jest.clearAllMocks()
  apiClient.postJson.mockResolvedValueOnce(null)
  const saved = { ...word, spellingRevision: 1 }
  apiClient.fetchJson.mockResolvedValueOnce(saved)
  await expect(
    wordRepository.update(word as Parameters<WordRepository['update']>[0]),
  ).resolves.toEqual(saved)
  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    `/words/${encodeURIComponent(word._id)}`,
    false,
    undefined,
  )
})
