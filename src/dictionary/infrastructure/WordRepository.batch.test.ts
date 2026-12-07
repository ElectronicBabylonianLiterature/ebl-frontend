import ApiClient from 'http/ApiClient'
import WordRepository from 'dictionary/infrastructure/WordRepository'

jest.mock('http/ApiClient')

const apiClient = new (ApiClient as jest.Mock<jest.Mocked<ApiClient>>)()
const repository = new WordRepository(apiClient)

beforeEach(() => jest.clearAllMocks())

it('deduplicates small lookups', async () => {
  apiClient.fetchJson.mockResolvedValue([])
  await repository.findAll(['Sîn I', 'Sîn I'])
  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    `/words?lemmas=${encodeURIComponent('Sîn I')}`,
    false,
    undefined,
  )
})

it('uses bounded body-based requests for long lists and comma-bearing IDs', async () => {
  const ids = Array.from({ length: 205 }, (_, i) => `Sîn-nāṣir, ${i} I`)
  apiClient.postJson.mockResolvedValue([])
  await repository.findAll([...ids, ids[0]])
  expect(apiClient.fetchJson).not.toHaveBeenCalled()
  expect(apiClient.postJson.mock.calls).toEqual([
    ['/words/batch', { ids: ids.slice(0, 100) }, false],
    ['/words/batch', { ids: ids.slice(100, 200) }, false],
    ['/words/batch', { ids: ids.slice(200) }, false],
  ])
})

it('does not make a request for an empty list', async () => {
  await expect(repository.findAll([])).resolves.toEqual([])
  expect(apiClient.fetchJson).not.toHaveBeenCalled()
  expect(apiClient.postJson).not.toHaveBeenCalled()
})
