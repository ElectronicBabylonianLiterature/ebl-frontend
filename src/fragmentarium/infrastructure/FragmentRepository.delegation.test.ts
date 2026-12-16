import { testDelegation, TestData } from 'test-support/utils'
import FragmentRepository from 'fragmentarium/infrastructure/FragmentRepository'
import { fragment, fragmentDto } from 'test-support/test-fragment'
import { colophonFactory } from 'test-support/colophon-fixtures'
import { stringify } from 'querystring'
import { textDto } from 'test-support/test-corpus-text'
import { chapterIdFactory } from 'test-support/chapter-fixtures'
import { manuscriptDtoFactory } from 'test-support/manuscript-fixtures'
import { wordDto } from 'test-support/test-word'
import { LemmaOption } from 'fragmentarium/ui/lemmatization/lemmaOptions'

const apiClient = {
  fetchJson: jest.fn(),
  postJson: jest.fn(),
  fetchBlob: jest.fn(),
}
const fragmentRepository = new FragmentRepository(apiClient)

const fragmentId = 'K 23+1234'
const path = (...parts: string[]): string =>
  ['/fragments', encodeURIComponent(fragmentId), ...parts].join('/')

const colophon = colophonFactory.build()
const lemmaAnnotations = {}
const scopes = ['CAIC']
const authorizedScopesField = 'authorized_scopes'
const colophonNames = ['Nabû-balāssu-iqbi']

const testData: TestData<FragmentRepository>[] = [
  new TestData(
    'fetchColophonNames',
    ['Nabû'],
    apiClient.fetchJson,
    colophonNames,
    [`/fragments/colophon-names?${stringify({ query: 'Nabû' })}`, false],
    Promise.resolve(colophonNames),
  ),
  new TestData(
    'updateScopes',
    [fragmentId, scopes],
    apiClient.postJson,
    fragment,
    [path('scopes'), { [authorizedScopesField]: scopes }],
    Promise.resolve(fragmentDto),
  ),
  new TestData(
    'updateLemmaAnnotation',
    [fragmentId, lemmaAnnotations],
    apiClient.postJson,
    fragment,
    [path('lemma-annotation'), lemmaAnnotations, true, undefined],
    Promise.resolve(fragmentDto),
  ),
  new TestData(
    'updateColophon',
    [fragmentId, colophon],
    apiClient.postJson,
    fragment,
    [path('colophon'), { colophon }],
    Promise.resolve(fragmentDto),
  ),
]

testDelegation(fragmentRepository, testData)

describe('findInCorpus', () => {
  const corpusPath = `${path()}/corpus`

  it('maps both attestation kinds from the response', async () => {
    apiClient.fetchJson.mockReturnValueOnce(
      Promise.resolve({
        manuscriptAttestations: [
          {
            text: textDto,
            chapterId: chapterIdFactory.build(),
            manuscript: manuscriptDtoFactory.build(),
            manuscriptSiglum: 'UrBM1',
          },
        ],
        uncertainFragmentAttestations: [
          { text: textDto, chapterId: chapterIdFactory.build() },
        ],
      }),
    )

    const result = await fragmentRepository.findInCorpus(fragmentId)

    expect(apiClient.fetchJson).toHaveBeenCalledWith(
      corpusPath,
      false,
      undefined,
    )
    expect(result.manuscriptAttestations).toHaveLength(1)
    expect(result.manuscriptAttestations[0].manuscriptSiglum).toEqual('UrBM1')
    expect(result.uncertainFragmentAttestations).toHaveLength(1)
  })

  it('treats missing attestation lists as empty', async () => {
    apiClient.fetchJson.mockReturnValueOnce(Promise.resolve({}))

    const result = await fragmentRepository.findInCorpus(fragmentId)

    expect(result.manuscriptAttestations).toEqual([])
    expect(result.uncertainFragmentAttestations).toEqual([])
  })
})

describe('collectLemmaSuggestions', () => {
  it('turns each suggested word into a lemma option keyed by token', async () => {
    apiClient.fetchJson.mockReturnValueOnce(
      Promise.resolve({ 'Word-1': [wordDto] }),
    )

    const suggestions =
      await fragmentRepository.collectLemmaSuggestions(fragmentId)

    expect(apiClient.fetchJson).toHaveBeenCalledWith(
      `${path()}/collect-lemmas`,
      false,
    )
    expect([...suggestions.keys()]).toEqual(['Word-1'])
    const [option] = suggestions.get('Word-1') as LemmaOption[]
    expect(option.value).toEqual(wordDto._id)
    expect(option.isSuggestion).toBe(true)
  })
})

describe('createFragment fills in every optional field', () => {
  const minimalDto = {
    ...fragmentDto,
    accession: null,
    acquisitions: undefined,
    joins: undefined,
    length: {},
    width: {},
    thickness: {},
    folios: undefined,
    record: undefined,
    references: undefined,
    uncuratedReferences: undefined,
    genres: undefined,
    projects: undefined,
    dossiers: undefined,
    date: undefined,
    datesInText: undefined,
    archaeology: undefined,
    colophon: undefined,
  }

  it('defaults each of them rather than failing', async () => {
    apiClient.fetchJson.mockReturnValueOnce(Promise.resolve(minimalDto))

    const result = await fragmentRepository.find(fragmentId)

    expect(result.accession).toEqual('')
    expect(result.acquisitions).toEqual([])
    expect(result.joins).toEqual([])
    expect(result.measures).toEqual({
      length: null,
      width: null,
      thickness: null,
      lengthNote: null,
      widthNote: null,
      thicknessNote: null,
    })
    expect(result.folios).toEqual([])
    expect([...result.record.entries()]).toEqual([])
    expect(result.references).toEqual([])
    expect(result.uncuratedReferences).toBeNull()
    expect(result.genres.genres).toEqual([])
    expect(result.projects).toEqual([])
    expect(result.dossiers).toEqual([])
    expect(result.date).toBeUndefined()
    expect(result.datesInText).toEqual([])
    expect(result.archaeology).toBeUndefined()
    expect(result.colophon).toBeUndefined()
  })
})
