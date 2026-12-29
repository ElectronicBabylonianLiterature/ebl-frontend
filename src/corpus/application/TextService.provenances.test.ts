import SentryErrorReporter from 'common/errors/SentryErrorReporter'
import { createLineTestData } from 'corpus/application/TextService.line.testSupport'
import {
  chapterDisplay,
  chapterDisplayDto,
  chapterId,
  createTextServiceTestContext,
} from 'corpus/application/TextService.testSupport'
import { deferred } from 'test-support/concurrencyLimiterHelpers'
import { chapter, chapterDto } from 'test-support/test-corpus-text'

jest.mock('bibliography/application/BibliographyService')
jest.mock('dictionary/application/WordService')
jest.mock('fragmentarium/application/FragmentService')
jest.mock('http/ApiClient')
jest.mock('common/errors/SentryErrorReporter')

const { apiClient, fragmentServiceMock, createService } =
  createTextServiceTestContext()

beforeEach(() => {
  jest.clearAllMocks()
})

const lineTestData = createLineTestData(apiClient)
const reads: [
  string,
  (service: ReturnType<typeof createService>) => Promise<object>,
  object,
  unknown,
][] = [
  [
    'findManuscripts',
    (service) => service.findManuscripts(chapterId),
    chapterDto.manuscripts,
    chapter.manuscripts,
  ],
  [
    'findChapterDisplay',
    (service) => service.findChapterDisplay(chapterId),
    chapterDisplayDto,
    chapterDisplay,
  ],
  [
    'findChapterLine',
    (service) => service.findChapterLine(chapterId, 0, 0),
    lineTestData.targetResult,
    lineTestData.expectedResult,
  ],
]

const scenarios = reads.map(([name, run, response, expected]) => ({
  name,
  run,
  client: apiClient.fetchJson,
  response,
  expected,
}))

test.each(scenarios)(
  '$name starts in parallel and retries after a failed provenance preload',
  async ({ run, client, response, expected }) => {
    const service = createService()
    const preload = deferred<void>()
    const error = new Error('provenances unavailable')
    fragmentServiceMock.fetchProvenances.mockReturnValueOnce(
      preload.promise.then(() => {
        throw error
      }),
    )
    client.mockResolvedValueOnce(response)

    const request = run(service)
    await Promise.resolve()

    expect(client).toHaveBeenCalledTimes(1)
    preload.resolve()
    await expect(request).rejects.toBe(error)
    expect(SentryErrorReporter.prototype.captureException).toHaveBeenCalledWith(
      error,
    )

    fragmentServiceMock.fetchProvenances.mockResolvedValueOnce([])
    client.mockResolvedValueOnce(response)
    await expect(run(service)).resolves.toEqual(expected)
    expect(fragmentServiceMock.fetchProvenances).toHaveBeenCalledTimes(2)
    expect(client).toHaveBeenCalledTimes(2)
  },
)

test('concurrent chapter readers share a failed preload and cache only the retry', async () => {
  const service = createService()
  const read = () => service.findChapterDisplay(chapterId)
  const stale = deferred<typeof chapterDisplayDto>()
  const error = new Error('provenances unavailable')
  fragmentServiceMock.fetchProvenances
    .mockRejectedValueOnce(error)
    .mockResolvedValueOnce([])
  apiClient.fetchJson
    .mockReturnValueOnce(stale.promise)
    .mockResolvedValueOnce(chapterDisplayDto)

  await Promise.all([
    expect(read()).rejects.toBe(error),
    expect(read()).rejects.toBe(error),
  ])
  expect(apiClient.fetchJson).toHaveBeenCalledTimes(1)
  expect(SentryErrorReporter.prototype.captureException).toHaveBeenCalledTimes(
    1,
  )

  const [first, second] = await Promise.all([read(), read()])
  expect(first).toEqual(chapterDisplay)
  expect(second).toBe(first)
  stale.resolve({ ...chapterDisplayDto, textName: 'stale' })
  await stale.promise
  await expect(read()).resolves.toBe(first)
  expect(apiClient.fetchJson).toHaveBeenCalledTimes(2)
  expect(fragmentServiceMock.fetchProvenances).toHaveBeenCalledTimes(2)
})
