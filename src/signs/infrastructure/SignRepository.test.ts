import { testDelegation, TestData } from 'test-support/utils'
import ApiClient, { isNotFoundError } from 'http/ApiClient'
import SignRepository from 'signs/infrastructure/SignRepository'
import Sign from 'signs/domain/Sign'
import { stringify } from 'common/utils/queryString'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import { signFactory } from 'test-support/sign-fixtures'
import { AnnotationTokenType } from 'fragmentarium/domain/annotation'

jest.mock('http/ApiClient')

const apiClient = new (ApiClient as jest.Mock<jest.Mocked<ApiClient>>)()
const signsRepository = new SignRepository(apiClient)
const signName = 'BAR'
const query = { value: 'bar', subIndex: 1 }
const abortSignal = new AbortController().signal

const resultStub = Sign.fromDto({
  name: '|E₂.BAR|',
  lists: [],
  values: [{ value: 'saŋŋa' }],
  logograms: [],
  fossey: [],
  mesZl: '',
  LaBaSi: '',
  unicode: [],
})
const getImagesResult = {
  fragmentNumber: 'K.6400',
  image: 'test-image',
  label: 'test-label',
  script: 'script-label',
}

const testData: TestData<SignRepository>[] = [
  new TestData(
    'find',
    [signName],
    apiClient.fetchJson,
    resultStub,
    [`/signs/${encodeURIComponent(signName)}`, false, undefined],
    Promise.resolve(resultStub),
  ),
  new TestData(
    'search',
    [query],
    apiClient.fetchJson,
    [resultStub],
    [`/signs?${stringify(query)}`, false, undefined],
    Promise.resolve([resultStub]),
  ),
  new TestData(
    'findMesZlKap2',
    [signName],
    apiClient.fetchJson,
    [{ number: '579', text: 'text' }],
    [
      `/signs/${encodeURIComponent(signName)}/meszl-kap2`,
      true,
      undefined,
      { expectedStatus: 404 },
    ],
    Promise.resolve([{ number: '579', text: 'text' }]),
  ),
  new TestData(
    'findMesZlAnhang2',
    [signName],
    apiClient.fetchJson,
    [{ number: '2. Anhang p1080 n35104', text: 'text' }],
    [
      `/signs/${encodeURIComponent(signName)}/meszl-anhang2`,
      true,
      undefined,
      { expectedStatus: 404 },
    ],
    Promise.resolve([{ number: '2. Anhang p1080 n35104', text: 'text' }]),
  ),
  new TestData(
    'getCentroidImages',
    [signName],
    apiClient.fetchJson,
    [getImagesResult],
    [
      `/signs/${encodeURIComponent(signName)}/images?centroids_only=true&include_unclustered=true`,
      false,
      undefined,
    ],
    Promise.resolve([getImagesResult]),
  ),
  new TestData(
    'getClusterVariants',
    [signName, 'cluster-id', 'NA'],
    apiClient.fetchJson,
    [getImagesResult],
    [
      `/signs/${encodeURIComponent(
        signName,
      )}/images/cluster/cluster-id?script=NA`,
      false,
    ],
    Promise.resolve([getImagesResult]),
  ),
  new TestData(
    'listAllSigns',
    [],
    apiClient.fetchJson,
    [],
    ['/signs/all', false],
    Promise.resolve([]),
  ),
  new TestData(
    'getUnicodeFromAtf',
    ['kur', abortSignal],
    apiClient.fetchJson,
    [],
    ['/signs/transliteration/kur', false, abortSignal, { expectedStatus: 422 }],
    Promise.resolve([]),
  ),
]

describe('test word repository', () => {
  testDelegation(signsRepository, testData)
})
describe('associate signs', () => {
  const tokens = [
    [
      new AnnotationToken(
        'kur1',
        AnnotationTokenType.HasSign,
        'kur1',
        [0],
        true,
        null,
        'kur1',
        1,
      ),
      new AnnotationToken(
        'kur2',
        AnnotationTokenType.HasSign,
        'kur2',
        [0],
        true,
        null,
        'kur2',
        1,
      ),
      new AnnotationToken(
        'single ruling',
        AnnotationTokenType.RulingDollarLine,
        'single ruling',
        [0],
        true,
        null,
        'kur2',
        1,
      ),
    ],
  ]
  it('succesfull', async () => {
    const sign1 = signFactory.build({ name: 'BAR' })
    jest
      .spyOn(signsRepository, 'search')
      .mockImplementationOnce(() =>
        Promise.resolve([sign1, signFactory.build()]),
      )
      .mockImplementationOnce(() => Promise.resolve([sign1]))
    await expect(signsRepository.associateSigns(tokens)).resolves.toStrictEqual(
      [
        [
          new AnnotationToken(
            'kur1',
            AnnotationTokenType.HasSign,
            'kur1',
            [0],
            true,
            sign1,
            'kur1',
            1,
          ),
          new AnnotationToken(
            'kur2',
            AnnotationTokenType.HasSign,
            'kur2',
            [0],
            true,
            sign1,
            'kur2',
            1,
          ),
          new AnnotationToken(
            'single ruling',
            AnnotationTokenType.RulingDollarLine,
            'single ruling',
            [0],
            true,
            null,
            'kur2',
            1,
          ),
        ],
      ],
    )
  })
  it('associate signs throws error', async () => {
    jest
      .spyOn(signsRepository, 'search')
      .mockImplementation(() => Promise.resolve([]))
    await expect(signsRepository.associateSigns(tokens)).rejects.toEqual(
      new Error("Reading 'kur1' with subIndex '1' has no corresponding Sign."),
    )
  })
  it('passes the abort signal to every sign search', async () => {
    const search = jest
      .spyOn(signsRepository, 'search')
      .mockImplementation(() => Promise.resolve([signFactory.build()]))

    await signsRepository.associateSigns(tokens, abortSignal)

    expect(search).toHaveBeenCalledTimes(2)
    search.mock.calls.forEach(([, signal]) => expect(signal).toBe(abortSignal))
  })
})

describe.each([['findMesZlKap2' as const], ['findMesZlAnhang2' as const]])(
  '%s',
  (method) => {
    const error = new Error('request failed')
    const mockIsNotFoundError = isNotFoundError as jest.MockedFunction<
      typeof isNotFoundError
    >

    it('returns no entries when the sign is not found', async () => {
      apiClient.fetchJson.mockReturnValueOnce(Promise.reject(error))
      mockIsNotFoundError.mockReturnValueOnce(true)
      await expect(signsRepository[method](signName)).resolves.toEqual([])
      expect(isNotFoundError).toHaveBeenCalledWith(error)
    })

    it('passes on other errors', async () => {
      apiClient.fetchJson.mockReturnValueOnce(Promise.reject(error))
      mockIsNotFoundError.mockReturnValueOnce(false)
      await expect(signsRepository[method](signName)).rejects.toBe(error)
    })
  },
)
