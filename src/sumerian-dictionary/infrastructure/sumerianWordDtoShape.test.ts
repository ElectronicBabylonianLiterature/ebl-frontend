import ApiClient from 'http/ApiClient'
import SumerianDictionaryRepository from 'sumerian-dictionary/infrastructure/SumerianDictionaryRepository'
import {
  assertSumerianWordDto,
  IncompatibleEntryError,
  incompatibleEntryMessage,
  isSumerianWordDto,
} from 'sumerian-dictionary/infrastructure/sumerianWordDtoShape'
import { minimalWordDto } from 'sumerian-dictionary/infrastructure/sumerianWordDtoTestData'

jest.mock('http/ApiClient')

const apiClient = new (ApiClient as jest.Mock<jest.Mocked<ApiClient>>)()
const repository = new SumerianDictionaryRepository(apiClient)

const { epsd2BaseRenderings, ...masterShapedDto } = minimalWordDto

describe('isSumerianWordDto', () => {
  it('accepts the entry shape the API serves', () => {
    expect(isSumerianWordDto(minimalWordDto)).toBe(true)
    expect(epsd2BaseRenderings).toBeDefined()
  })

  it('accepts an attestation without periods', () => {
    expect(
      isSumerianWordDto({ ...minimalWordDto, attestation: { count: 1 } }),
    ).toBe(true)
  })

  it.each([
    ['nothing', null],
    ['a list', [minimalWordDto]],
    ['no id', { ...minimalWordDto, _id: 1 }],
    ['no base renderings (API master)', masterShapedDto],
    [
      'period names as strings',
      { ...minimalWordDto, attestation: { periods: ['Ur III'] } },
    ],
    [
      'periods that are not a list',
      { ...minimalWordDto, attestation: { periods: 'Ur III' } },
    ],
    ['no attestation', { ...minimalWordDto, attestation: null }],
    ['no sources', { ...minimalWordDto, sources: undefined }],
    ['no match', { ...minimalWordDto, match: [] }],
  ])('refuses %s', (_, value) => {
    expect(isSumerianWordDto(value)).toBe(false)
  })
})

describe('assertSumerianWordDto', () => {
  it('returns a compatible entry unchanged', () => {
    expect(assertSumerianWordDto(minimalWordDto)).toBe(minimalWordDto)
  })

  it('throws an error the reader can act on', () => {
    expect(() => assertSumerianWordDto(masterShapedDto)).toThrow(
      new IncompatibleEntryError(),
    )
  })
})

it('rejects an incompatible entry from the API with a readable error', async () => {
  apiClient.fetchJson.mockResolvedValueOnce(masterShapedDto)
  const result = repository.find('o0032940')
  await expect(result).rejects.toBeInstanceOf(IncompatibleEntryError)
  await expect(result).rejects.toThrow(incompatibleEntryMessage)
})
