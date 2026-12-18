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

  const [annotation] = await signsRepository.getCentroidImages('BAR')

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

it('follows offsets across empty pages and converts all dated variants', async () => {
  const first = { fragmentNumber: 'K.1', date: dateDto }
  const last = { fragmentNumber: 'K.2', date: dateDto }
  apiClient.fetchJson
    .mockResolvedValueOnce({ items: [first], nextOffset: 3 })
    .mockResolvedValueOnce({ items: [], nextOffset: 7 })
    .mockResolvedValueOnce({ items: [last], nextOffset: null })

  const variants = await signsRepository.getClusterVariants(
    'A/B',
    'a+b',
    'M A',
    abortSignal,
  )

  expect(variants).toEqual(
    ['K.1', 'K.2'].map((fragmentNumber) => ({
      fragmentNumber,
      date: MesopotamianDate.fromJson(dateDto),
    })),
  )
  expect(apiClient.fetchJson.mock.calls).toEqual(
    [0, 3, 7].map((offset) => [
      `/signs/A%2FB/images/cluster/a%2Bb?script=M%20A&offset=${offset}`,
      false,
      abortSignal,
    ]),
  )
})

it.each([3, 2, 4.5, 2 ** 31, undefined])(
  'rejects invalid continuation offset %s',
  async (nextOffset) => {
    apiClient.fetchJson
      .mockResolvedValueOnce({ items: [], nextOffset: 3 })
      .mockResolvedValueOnce({ items: [], nextOffset })

    await expect(signsRepository.getCentroidImages('BAR')).rejects.toThrow(
      'Invalid sign image page',
    )
    expect(apiClient.fetchJson).toHaveBeenCalledTimes(2)
  },
)

it('rejects a page without items', async () => {
  apiClient.fetchJson.mockResolvedValueOnce({ nextOffset: null })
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
  apiClient.fetchJson.mockResolvedValueOnce({ items: [], nextOffset: 1 })
  const pending = signsRepository.getCentroidImages('BAR', controller.signal)
  controller.abort()
  await expect(pending).rejects.toMatchObject({ name: 'AbortError' })
  expect(apiClient.fetchJson).toHaveBeenCalledTimes(1)
})

it('uses the long period name for an unclassified cluster', async () => {
  apiClient.fetchJson.mockResolvedValueOnce({ items: [], nextOffset: null })
  await signsRepository.getClusterVariants('BAR', 'a', '')
  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    '/signs/BAR/images/cluster/a?script=None&offset=0',
    false,
    undefined,
  )
})
