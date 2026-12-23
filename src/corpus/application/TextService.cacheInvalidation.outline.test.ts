import { noLineChanges } from 'corpus/application/edit-lite/lineEdits'
import { apiOutline } from 'corpus/application/edit-lite/chapterEditSource.testSupport'
import {
  ChapterEndpoint,
  ChapterRequestBody,
} from 'corpus/application/edit-lite/ChapterEditSource'
import {
  createChapterCacheTestContext,
  createHttpSuccessPostJsonMock,
  freshDisplayDto,
} from 'corpus/application/TextService.cacheInvalidation.testSupport'
import { chapterId } from 'corpus/application/TextService.testSupport'

jest.mock('bibliography/application/BibliographyService')
jest.mock('dictionary/application/WordService')
jest.mock('fragmentarium/application/FragmentService')
jest.mock('http/ApiClient')

const saves: readonly [ChapterEndpoint, ChapterRequestBody][] = [
  ['lines', noLineChanges],
  ['lines/move', { from: 0, to: 1 }],
  ['import', { atf: '1. kur' }],
  ['manuscripts', { manuscripts: [], uncertainFragments: [] }],
  ['lines/3/alignment', { alignment: [] }],
  ['lines/3/lemmatization', { lemmatization: [] }],
]

test.each(saves)(
  '%s saves that return the outline refresh a warm chapter display',
  async (endpoint, body) => {
    const { apiClient, service } = createChapterCacheTestContext()
    apiClient.postJson.mockImplementation(
      createHttpSuccessPostJsonMock(Promise.resolve(apiOutline)),
    )
    await expect(service.findChapterDisplay(chapterId)).resolves.toMatchObject({
      atf: 'old display',
    })

    await service.updateChapterOutline(chapterId, endpoint, body, 'revision-1')
    apiClient.fetchJson.mockResolvedValue(freshDisplayDto)

    await expect(service.findChapterDisplay(chapterId)).resolves.toMatchObject({
      atf: 'saved display',
    })
    expect(apiClient.fetchJson).toHaveBeenCalledTimes(2)
  },
)

test('a refused save that returns the outline keeps the warm chapter display', async () => {
  const { apiClient, service } = createChapterCacheTestContext()
  apiClient.postJson.mockRejectedValue(new Error('refused'))
  await service.findChapterDisplay(chapterId)

  await expect(
    service.updateEditedLines(chapterId, noLineChanges),
  ).rejects.toThrow('refused')

  await expect(service.findChapterDisplay(chapterId)).resolves.toMatchObject({
    atf: 'old display',
  })
  expect(apiClient.fetchJson).toHaveBeenCalledTimes(1)
})

test.each<[ChapterEndpoint, number]>([
  ['manuscripts', 2],
  ['import', 2],
  ['lines', 1],
  ['lines/move', 1],
])('a %s save reloads the text list %i time(s)', async (endpoint, requests) => {
  const { apiClient, service } = createChapterCacheTestContext()
  apiClient.fetchJson.mockResolvedValue([])
  apiClient.postJson.mockImplementation(
    createHttpSuccessPostJsonMock(Promise.resolve(apiOutline)),
  )
  await service.list()

  await service.updateChapterOutline(chapterId, endpoint, noLineChanges)
  await service.list()

  expect(
    apiClient.fetchJson.mock.calls.filter(([path]) => path === '/texts'),
  ).toHaveLength(requests)
})

test('a successful line edit invalidates completed and pending search pages', async () => {
  const { apiClient, service } = createChapterCacheTestContext()
  const query = { lemmas: 'ina I', offset: 0 }
  const old = { items: [], matchCountTotal: 1 }
  const fresh = { items: [], matchCountTotal: 2 }
  apiClient.fetchJson.mockResolvedValueOnce(old)
  await expect(service.query(query)).resolves.toBe(old)
  let resolvePending!: (value: typeof old) => void
  apiClient.fetchJson.mockReturnValueOnce(
    new Promise((resolve) => {
      resolvePending = resolve
    }),
  )
  const secondPage = { ...query, offset: 50 }
  const pending = service.query(secondPage)
  await service.updateEditedLines(chapterId, noLineChanges)
  apiClient.fetchJson.mockResolvedValue(fresh)
  await expect(service.query(query)).resolves.toBe(fresh)
  await expect(service.query(secondPage)).resolves.toBe(fresh)
  resolvePending(old)
  await pending
  await expect(service.query(secondPage)).resolves.toBe(fresh)
  expect(apiClient.fetchJson).toHaveBeenCalledTimes(4)
})
