import { provenances, upsertProvenanceRecord } from 'corpus/domain/provenance'
import { FragmentCache } from 'fragmentarium/application/fragmentCache'
import { chapterDto } from 'test-support/test-corpus-text'
import { isNoteLine } from 'transliteration/domain/type-guards'
import { lines } from 'test-support/test-fragment'
import {
  chapterId,
  chapterUrl,
  createTextServiceTestContext,
  oldSiglumReferenceDto,
} from 'corpus/application/TextService.testSupport'

jest.mock('bibliography/application/BibliographyService')
jest.mock('dictionary/application/WordService')
jest.mock('fragmentarium/application/FragmentService')
jest.mock('http/ApiClient')
jest.mock('common/errors/SentryErrorReporter')

const { apiClient, fragmentServiceMock, textService } =
  createTextServiceTestContext()

const noteText = 'a paratext note'

const noteLineDto = {
  type: 'NoteLine',
  prefix: '#note: ',
  content: [],
  parts: [{ text: noteText, type: 'StringPart' }],
}

const rulingLineDto = {
  type: 'RulingDollarLine',
  prefix: '$',
  content: [],
  number: 'SINGLE',
  status: null,
  displayValue: 'single ruling',
}

function lineDetailsDto(paratext: Record<string, unknown>[]) {
  return {
    variants: [
      {
        reconstruction: [],
        note: null,
        manuscripts: [
          {
            provenance: 'Nippur',
            periodModifier: 'Early',
            period: 'Ur III',
            siglumDisambiguator: '1',
            oldSigla: [{ siglum: 'OS1', reference: oldSiglumReferenceDto }],
            type: 'School',
            labels: ['o'],
            line: lines[0],
            paratext: paratext,
            references: [],
            joins: [],
            museumNumber: 'BM.X',
            isInFragmentarium: false,
            accession: 'X.1',
          },
        ],
        parallelLines: [],
        intertext: [],
        originalIndex: 0,
        isPrimaryVariant: true,
      },
    ],
  }
}

beforeEach(() => {
  fragmentServiceMock.fetchProvenances.mockReturnValue(Promise.resolve([]))
})

test('Injects references into a paratext note line', async () => {
  apiClient.fetchJson.mockResolvedValueOnce(lineDetailsDto([noteLineDto]))

  const lineDetails = await textService.findChapterLine(chapterId, 0, 0)
  const paratext = lineDetails.variants[0].manuscripts[0].paratext
  const noteLine = paratext[0]

  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    `${chapterUrl}/lines/0`,
    false,
    undefined,
  )
  expect(isNoteLine(noteLine)).toBe(true)
  expect(isNoteLine(noteLine) && noteLine.parts).toEqual([
    { text: noteText, type: 'StringPart' },
  ])
})

test('Leaves a paratext line that is not a note untouched', async () => {
  apiClient.fetchJson.mockResolvedValueOnce(lineDetailsDto([rulingLineDto]))

  const lineDetails = await textService.findChapterLine(chapterId, 0, 0)
  const paratext = lineDetails.variants[0].manuscripts[0].paratext

  expect(paratext).toHaveLength(1)
  expect(isNoteLine(paratext[0])).toBe(false)
})

test('manuscript and line reads share a provenance retry and recover their sigla', async () => {
  const cache = new FragmentCache(() => 'reader')
  const error = new Error('provenances unavailable')
  const record = {
    id: 'retry-site',
    longName: 'Retry site',
    abbreviation: 'Ret',
    sortKey: 1,
  }
  const load = jest
    .fn(() => {
      upsertProvenanceRecord(record)
      return Promise.resolve([record])
    })
    .mockRejectedValueOnce(error)
  fragmentServiceMock.fetchProvenances.mockImplementation(() =>
    cache.allProvenances(load),
  )
  const manuscript = {
    ...chapterDto.manuscripts[0],
    provenance: record.longName,
  }
  const line = lineDetailsDto([])
  line.variants[0].manuscripts[0].provenance = record.longName
  const readBoth = () => {
    apiClient.fetchJson
      .mockResolvedValueOnce([manuscript])
      .mockResolvedValueOnce(line)
    return [
      textService.findManuscripts(chapterId),
      textService.findChapterLine(chapterId, 0, 0),
    ] as const
  }

  await Promise.all(readBoth().map((read) => expect(read).rejects.toBe(error)))
  expect(load).toHaveBeenCalledTimes(1)
  expect(provenances.some(({ name }) => name === record.longName)).toBe(false)

  const [[retried], details] = await Promise.all(readBoth())
  expect(retried.siglum).toMatch(/^Ret/)
  expect(details.variants[0].manuscripts[0].siglum).toMatch(/^Ret/)
  await Promise.all(readBoth())
  expect(load).toHaveBeenCalledTimes(2)
})

test('waits for provenance before reading manuscript sigla on a direct Dictionary visit', async () => {
  const lineDetails = lineDetailsDto([])
  const record = {
    id: 'lemma-site',
    longName: 'Lemma site',
    parent: 'Region',
    abbreviation: 'Lem',
    sortKey: 1,
  }
  lineDetails.variants[0].manuscripts[0].provenance = record.longName
  apiClient.fetchJson.mockResolvedValueOnce([{ lineDetails }])
  let finishLoading = (): void => undefined
  fragmentServiceMock.fetchProvenances.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finishLoading = () => {
          upsertProvenanceRecord(record)
          resolve([record])
        }
      }),
  )

  const result = textService.searchLemma('word')
  expect(fragmentServiceMock.fetchProvenances).toHaveBeenCalled()
  expect(apiClient.fetchJson).toHaveBeenCalledWith(
    '/lemmasearch?genre&lemma=word',
    false,
    undefined,
  )
  await Promise.resolve()
  expect(provenances.some(({ name }) => name === record.longName)).toBe(false)
  finishLoading()

  const [line] = await result
  const manuscript = line.lineDetails.variants[0].manuscripts[0]
  expect(manuscript.siglum).toMatch(/^Lem/)
  expect(manuscript.provenance.parent).toBe('Region')
})
