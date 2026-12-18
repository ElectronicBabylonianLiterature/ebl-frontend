import SignRepository from 'signs/infrastructure/SignRepository'
import SignService from 'signs/application/SignService'
import { TestData, testDelegation } from 'test-support/utils'

jest.mock('signs/infrastructure/SignRepository')

const resultStub = {}
const abortSignal = new AbortController().signal
const signRepository = new (SignRepository as jest.Mock<
  jest.Mocked<SignRepository>
>)()

const signService = new SignService(signRepository)

const testData: TestData<SignService>[] = [
  new TestData('find', ['signName'], signRepository.find, resultStub, [
    'signName',
    undefined,
  ]),
  new TestData(
    'search',
    [{ value: 'bar', subIndex: 1 }],
    signRepository.search,
    resultStub,
    [{ value: 'bar', subIndex: 1 }, undefined],
  ),
  new TestData(
    'getCentroidImages',
    ['signName'],
    signRepository.getCentroidImages,
    [resultStub],
    ['signName', undefined],
  ),
  new TestData(
    'getClusterVariants',
    ['signName', 'cluster-id', 'NA', abortSignal],
    signRepository.getClusterVariants,
    [resultStub],
  ),
  new TestData('listAllSigns', [], signRepository.listAllSigns, []),
  new TestData(
    'findMesZlKap2',
    ['signName'],
    signRepository.findMesZlKap2,
    [{ number: '579', text: 'text' }],
    ['signName', undefined],
  ),
  new TestData(
    'findMesZlAnhang2',
    ['signName'],
    signRepository.findMesZlAnhang2,
    [{ number: '2. Anhang p1080 n35104', text: 'text' }],
    ['signName', undefined],
  ),
  new TestData(
    'findSignsByOrder',
    ['signName', 'neoBabylonianOnset'],
    signRepository.findSignsByOrder,
    resultStub,
    ['signName', 'neoBabylonianOnset', undefined],
  ),
  new TestData(
    'getUnicodeFromAtf',
    ['kur', abortSignal],
    signRepository.getUnicodeFromAtf,
    [resultStub],
    ['kur', abortSignal],
  ),
  new TestData(
    'associateSigns',
    [[], abortSignal],
    signRepository.associateSigns,
    [],
    [[], abortSignal, undefined],
  ),
]

describe('test sign Service', () => {
  testDelegation(signService, testData)
})
