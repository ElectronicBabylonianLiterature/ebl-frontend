import ApiClient from 'http/ApiClient'
import WordRepository from 'dictionary/infrastructure/WordRepository'
import WordService from 'dictionary/application/WordService'
import { wordFactory } from 'test-support/word-fixtures'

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

it('uses bounded body-based requests for comma-bearing IDs', async () => {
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

it('sends an authenticated correction for the existing dictionary ID', async () => {
  const updated = wordFactory.build({ _id: 'Name I', lemma: ['Corrected'] })
  apiClient.postJson.mockResolvedValueOnce(updated)
  await expect(
    new WordService(repository).correctProperNoun(
      'Name I',
      'Name',
      'Corrected',
    ),
  ).resolves.toBe(updated)
  expect(apiClient.postJson).toHaveBeenCalledWith(
    '/words/correct-proper-noun',
    { id: 'Name I', expectedLemma: 'Name', lemma: 'Corrected' },
  )
})

it('does not start an already cancelled lookup', async () => {
  const controller = new AbortController()
  controller.abort()

  await expect(
    repository.findAll(['Name I'], controller.signal),
  ).rejects.toMatchObject({
    name: 'AbortError',
  })
  expect(apiClient.fetchJson).not.toHaveBeenCalled()
  expect(apiClient.postJson).not.toHaveBeenCalled()
})

it('stops issuing batches when the caller cancels an outstanding lookup', async () => {
  const ids = Array.from({ length: 205 }, (_, i) => `Name, ${i} I`)
  const controller = new AbortController()
  const { promise, resolve } = Promise.withResolvers<[]>()
  apiClient.postJson.mockReturnValueOnce(promise)

  const lookup = repository.findAll(ids, controller.signal)
  controller.abort()
  resolve([])

  await expect(lookup).rejects.toMatchObject({ name: 'AbortError' })
  expect(apiClient.postJson).toHaveBeenCalledTimes(1)
  expect(apiClient.postJson).toHaveBeenCalledWith(
    '/words/batch',
    { ids: ids.slice(0, 100) },
    false,
  )
})

it('uses bounded GET requests for long comma-free lists', async () => {
  const ids = Array.from({ length: 205 }, (_, i) => `N${i}`)
  apiClient.fetchJson.mockResolvedValue([])
  await repository.findAll(ids)
  expect(apiClient.postJson).not.toHaveBeenCalled()
  expect(apiClient.fetchJson.mock.calls).toEqual(
    [ids.slice(0, 100), ids.slice(100, 200), ids.slice(200)].map((chunk) => [
      `/words?lemmas=${encodeURIComponent(chunk.join(','))}`,
      false,
      undefined,
    ]),
  )
})

it('splits GET requests by encoded URL length as well as ID count', async () => {
  const ids = Array.from({ length: 40 }, (_, i) => `${'š'.repeat(20)} ${i} I`)
  apiClient.fetchJson.mockResolvedValue([])
  await repository.findAll(ids)
  expect(apiClient.postJson).not.toHaveBeenCalled()
  const paths = apiClient.fetchJson.mock.calls.map(([path]) => path)
  expect(paths.length).toBeGreaterThan(1)
  expect(paths.every((path) => path.length <= 1500)).toBe(true)
  expect(
    paths.flatMap((path) => decodeURIComponent(path.split('=')[1]).split(',')),
  ).toEqual(ids)
})

it('does not request another GET chunk after cancellation', async () => {
  const ids = Array.from({ length: 205 }, (_, i) => `N${i}`)
  const controller = new AbortController()
  const { promise, resolve } = Promise.withResolvers<[]>()
  apiClient.fetchJson.mockReturnValueOnce(promise)

  const lookup = repository.findAll(ids, controller.signal)
  controller.abort()
  resolve([])

  await expect(lookup).rejects.toMatchObject({ name: 'AbortError' })
  expect(apiClient.fetchJson).toHaveBeenCalledTimes(1)
  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    `/words?lemmas=${encodeURIComponent(ids.slice(0, 100).join(','))}`,
    false,
    controller.signal,
  )
})
