import { testDelegation, TestData } from 'test-support/utils'
import WordService, { expandOrigins } from 'dictionary/application/WordService'
import WordRepository from 'dictionary/infrastructure/WordRepository'
import { wordFactory } from 'test-support/word-fixtures'

jest.mock('dictionary/infrastructure/WordRepository')

const resultStub = {}
const wordRepository = new (WordRepository as jest.Mock<
  jest.Mocked<WordRepository>
>)()

const wordService = new WordService(wordRepository)

const wordToUpdate = wordFactory.build({ _id: 'id' })

const testData: TestData<WordService>[] = [
  new TestData('find', ['id'], wordRepository.find, resultStub, [
    'id',
    undefined,
  ]),
  new TestData('findAll', [['id', 'id2']], wordRepository.findAll, resultStub, [
    ['id', 'id2'],
    undefined,
  ]),
  new TestData(
    'search',
    [{ word: 'aklu' }],
    wordRepository.search,
    resultStub,
    ['word=aklu', undefined],
  ),
  new TestData(
    'search',
    [{ word: 'qaltu', origin: ['CDA', 'SAD'] }],
    wordRepository.search,
    resultStub,
    ['origin=CDA&origin=CDA_ADDENDA&origin=SAD&word=qaltu', undefined],
  ),
  new TestData(
    'searchLemma',
    ['aklu I'],
    wordRepository.searchLemma,
    resultStub,
    ['aklu I', undefined],
  ),
  new TestData('update', [wordToUpdate], wordRepository.update, resultStub, [
    wordToUpdate,
  ]),
  new TestData(
    'createProperNoun',
    ['Shamash', 'DN'],
    wordRepository.createProperNoun,
    resultStub,
    ['Shamash', 'DN'],
  ),
  new TestData(
    'listAllWords',
    [],
    wordRepository.listAllWords,
    [],
    [undefined],
  ),
]
describe('test word Service', () => {
  testDelegation(wordService, testData)
})

test('searchLemma resolves to no words for an empty lemma', async () => {
  jest.clearAllMocks()
  await expect(wordService.searchLemma('')).resolves.toEqual([])
  expect(wordRepository.searchLemma).not.toHaveBeenCalled()
})

describe('expandOrigins', () => {
  it('adds the CDA Addenda to the CDA', () => {
    expect(expandOrigins(['CDA'])).toEqual(['CDA', 'CDA_ADDENDA'])
  })
  it('leaves other sources as they are', () => {
    expect(expandOrigins(['SAD', 'AFO_REGISTER'])).toEqual([
      'SAD',
      'AFO_REGISTER',
    ])
  })
  it('lists each source once', () => {
    expect(expandOrigins(['CDA', 'CDA_ADDENDA'])).toEqual([
      'CDA',
      'CDA_ADDENDA',
    ])
  })
  it('keeps an absent filter absent (all sources)', () => {
    expect(expandOrigins(undefined)).toBeUndefined()
  })
})
