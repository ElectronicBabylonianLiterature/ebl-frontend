import ApiClient from 'http/ApiClient'
import SignRepository from 'signs/infrastructure/SignRepository'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import { AnnotationTokenType } from 'fragmentarium/domain/annotation'
import { MesopotamianDate } from 'chronology/domain/Date'

jest.mock('http/ApiClient')

const apiClient = new (ApiClient as jest.Mock<jest.Mocked<ApiClient>>)()
const signsRepository = new SignRepository(apiClient)
const abortSignal = new AbortController().signal
const dateDto = {
  year: { value: '1' },
  month: { value: '1' },
  day: { value: '1' },
  isSeleucidEra: true,
}

beforeEach(() => {
  jest.clearAllMocks()
})

it('keeps a number token without a matching sign unchanged', async () => {
  const numberToken = new AnnotationToken(
    '1',
    AnnotationTokenType.Number,
    '1',
    [0],
    true,
    null,
    '1',
    1,
  )
  apiClient.fetchJson.mockResolvedValueOnce([])

  await expect(
    signsRepository.associateSigns([[numberToken]]),
  ).resolves.toStrictEqual([[numberToken]])
})

it('turns a dated cropped annotation into a MesopotamianDate', async () => {
  apiClient.fetchJson.mockResolvedValueOnce([
    { fragmentNumber: 'K.1', image: 'image', script: 'NA', date: dateDto },
  ])

  const {
    items: [annotation],
  } = await signsRepository.getCentroidImages('BAR')

  expect(annotation.date).toEqual(MesopotamianDate.fromJson(dateDto))
})

it('passes the abort signal when finding signs by order', async () => {
  apiClient.fetchJson.mockResolvedValueOnce([[]])

  await signsRepository.findSignsByOrder(
    'BAR',
    'neoBabylonianOnset',
    abortSignal,
  )

  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    '/signs/BAR/neoBabylonianOnset',
    false,
    abortSignal,
  )
})

it('loads the next page only when requested and escapes its cursor', async () => {
  apiClient.fetchJson
    .mockResolvedValueOnce({ items: [], nextCursor: 'a+b=' })
    .mockResolvedValueOnce({
      items: [{ fragmentNumber: 'K.1', date: dateDto }],
      nextCursor: null,
    })
  const variants = await signsRepository.getClusterVariants(
    'A/B',
    'a+b',
    'M A',
    abortSignal,
  )
  expect(apiClient.fetchJson).toHaveBeenCalledTimes(1)
  const next = await variants.more?.(abortSignal)
  expect(next?.items[0].date).toEqual(MesopotamianDate.fromJson(dateDto))
  expect(next?.more).toBeUndefined()
  expect(apiClient.fetchJson.mock.calls).toEqual(
    ['start', 'a%2Bb%3D'].map((cursor) => [
      `/signs/A%2FB/images/cluster/a%2Bb?script=M%20A&cursor=${cursor}`,
      false,
      abortSignal,
    ]),
  )
})

it.each(['start', '', 3, 'a'.repeat(4097), undefined])(
  'rejects invalid continuation cursor %#',
  async (nextCursor) => {
    apiClient.fetchJson.mockResolvedValueOnce({ items: [], nextCursor })
    await expect(signsRepository.getCentroidImages('BAR')).rejects.toThrow(
      'Invalid sign image page',
    )
  },
)

it('rejects repeated cursors', async () => {
  apiClient.fetchJson.mockResolvedValue({ items: [], nextCursor: 'repeat' })
  const page = await signsRepository.getCentroidImages('BAR')
  await expect(page.more?.(abortSignal)).rejects.toThrow(
    'Invalid sign image page',
  )
})

it('rejects a page without items', async () => {
  apiClient.fetchJson.mockResolvedValueOnce({ nextCursor: null })
  await expect(signsRepository.getCentroidImages('BAR')).rejects.toThrow(
    'Invalid sign image page',
  )
})

it('does not request a cancelled preview', async () => {
  const controller = new AbortController()
  controller.abort()
  await expect(
    signsRepository.getCentroidImages('BAR', controller.signal),
  ).rejects.toMatchObject({ name: 'AbortError' })
  expect(apiClient.fetchJson).not.toHaveBeenCalled()
})

it('does not follow a page that arrived after cancellation', async () => {
  const controller = new AbortController()
  apiClient.fetchJson.mockResolvedValueOnce({ items: [], nextCursor: 1 })
  const pending = signsRepository.getCentroidImages('BAR', controller.signal)
  controller.abort()
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  expect(apiClient.fetchJson).toHaveBeenCalledTimes(1)
})

it('uses the long period name for an unclassified cluster', async () => {
  apiClient.fetchJson.mockResolvedValueOnce({ items: [], nextCursor: null })
  await signsRepository.getClusterVariants('BAR', 'a', '')
  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    '/signs/BAR/images/cluster/a?script=None&cursor=start',
    false,
    undefined,
  )
})
