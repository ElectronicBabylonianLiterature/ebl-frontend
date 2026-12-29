import SentryErrorReporter from 'common/errors/SentryErrorReporter'
import { chapter, chapterDto } from 'test-support/test-corpus-text'
import {
  chapterId,
  chapterUrl,
  createTextServiceTestContext,
} from 'corpus/application/TextService.testSupport'

jest.mock('bibliography/application/BibliographyService')
jest.mock('dictionary/application/WordService')
jest.mock('fragmentarium/application/FragmentService')
jest.mock('http/ApiClient')
jest.mock('common/errors/SentryErrorReporter')

const { apiClient, fragmentServiceMock, textService, createService } =
  createTextServiceTestContext()

beforeEach(() => {
  jest.clearAllMocks()
  fragmentServiceMock.fetchProvenances.mockReturnValue(Promise.resolve([]))
})

test('listAllTexts', async () => {
  textService.listAllTexts()
  expect(apiClient.fetchJson).toHaveBeenCalledWith('/corpus/texts/all', false)
})

test('listAllChapters', async () => {
  textService.listAllChapters()
  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    '/corpus/chapters/all',
    false,
  )
})

describe('findManuscripts provenance preload', () => {
  test('reports provenance preload errors and rejects the manuscript read', async () => {
    const service = createService()
    const provenanceError = new Error('provenance request failed')

    fragmentServiceMock.fetchProvenances.mockReturnValueOnce(
      Promise.reject(provenanceError),
    )
    apiClient.fetchJson.mockResolvedValueOnce(chapterDto.manuscripts)

    await expect(service.findManuscripts(chapterId)).rejects.toBe(
      provenanceError,
    )

    const captureException = SentryErrorReporter.prototype
      .captureException as jest.Mock
    expect(captureException).toHaveBeenCalledTimes(1)
    expect(captureException.mock.calls[0][0]).toBe(provenanceError)
    expect(fragmentServiceMock.fetchProvenances).toHaveBeenCalled()
    expect(apiClient.fetchJson).toHaveBeenCalledWith(
      `${chapterUrl}/manuscripts`,
      false,
      undefined,
    )
  })

  test('retries provenance preload after a failed first attempt', async () => {
    const service = createService()
    const provenanceError = new Error('temporary provenance failure')

    fragmentServiceMock.fetchProvenances.mockReturnValueOnce(
      Promise.reject(provenanceError),
    )
    apiClient.fetchJson.mockResolvedValueOnce(chapterDto.manuscripts)

    fragmentServiceMock.fetchProvenances.mockReturnValueOnce(
      Promise.resolve([]),
    )
    apiClient.fetchJson.mockResolvedValueOnce(chapterDto.manuscripts)

    await expect(service.findManuscripts(chapterId)).rejects.toBe(
      provenanceError,
    )
    await expect(service.findManuscripts(chapterId)).resolves.toEqual(
      chapter.manuscripts,
    )

    expect(fragmentServiceMock.fetchProvenances).toHaveBeenCalledTimes(2)
  })
})

test('query', async () => {
  const queryResult = { items: [], matchCountTotal: 0 }
  apiClient.fetchJson.mockResolvedValueOnce(queryResult)

  await expect(textService.query({ lemmas: 'foo' })).resolves.toEqual(
    queryResult,
  )
  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    '/corpus/query?lemmas=foo',
    false,
    undefined,
  )
})

test('query sends the bounded Corpus pagination contract', async () => {
  const queryResult = {
    items: [],
    totalChapters: 237,
    matchCountTotal: 0,
    hasNextPage: true,
  }
  apiClient.fetchJson.mockResolvedValueOnce(queryResult)

  await expect(
    textService.query({ lemmas: 'foo', limit: 25, offset: 50 }),
  ).resolves.toEqual(queryResult)
  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    '/corpus/query?lemmas=foo&limit=25&offset=50',
    false,
    undefined,
  )
})

test('searchLemma without a genre', async () => {
  apiClient.fetchJson.mockResolvedValueOnce([])

  await expect(textService.searchLemma('lemmaId')).resolves.toEqual([])
  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    '/lemmasearch?genre&lemma=lemmaId',
    false,
    undefined,
  )
})

test('A failing cache scope falls back to the default scope', async () => {
  const service = createService(() => {
    throw new Error('no session')
  })
  const queryResult = { items: [], matchCountTotal: 0 }
  apiClient.fetchJson.mockResolvedValue(queryResult)

  await expect(service.query({ lemmas: 'foo' })).resolves.toEqual(queryResult)
  await expect(service.query({ lemmas: 'foo' })).resolves.toEqual(queryResult)

  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    '/corpus/query?lemmas=foo',
    false,
    undefined,
  )
})
