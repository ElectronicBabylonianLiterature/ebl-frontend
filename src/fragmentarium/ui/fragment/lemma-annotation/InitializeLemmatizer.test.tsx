import React from 'react'
import { fireEvent, render, RenderResult, screen } from '@testing-library/react'
import { InitializeLemmatizer } from 'fragmentarium/ui/fragment/lemma-annotation/InitializeLemmatizer'
import { Text } from 'transliteration/domain/text'
import { AbstractLine } from 'transliteration/domain/abstract-line'
import WordService from 'dictionary/application/WordService'
import FragmentService from 'fragmentarium/application/FragmentService'
import Word from 'dictionary/domain/Word'
import textLine from 'test-support/lines/text-line'
import { TextLine } from 'transliteration/domain/text-line'
import { AkkadianWord } from 'transliteration/domain/token'
import { wordFactory } from 'test-support/word-fixtures'
import { fragmentFactory } from 'test-support/fragment-fixtures'

const token: AkkadianWord = {
  enclosureType: [],
  erasure: 'NONE',
  cleanValue: 'kur',
  value: 'kur',
  language: 'AKKADIAN',
  normalized: true,
  lemmatizable: true,
  alignable: true,
  uniqueLemma: ['aklu I'],
  alignment: null,
  variant: null,
  modifiers: [],
  parts: [
    {
      enclosureType: [],
      erasure: 'NONE',
      cleanValue: 'kur',
      value: 'kur',
      name: 'kur',
      nameParts: [
        {
          enclosureType: [],
          erasure: 'NONE',
          cleanValue: 'kur',
          value: 'kur',
          type: 'ValueToken',
        },
      ],
      subIndex: 1,
      modifiers: [],
      flags: [],
      sign: null,
      type: 'Reading',
    },
  ],
  type: 'AkkadianWord',
  hasVariantAlignment: false,
  hasOmittedAlignment: false,
}
const partlyLemmatizedLine = new TextLine({
  prefix: '2.',
  content: [token],
  lineNumber: {
    number: 2,
    hasPrime: false,
    prefixModifier: null,
    suffixModifier: null,
    type: 'LineNumber',
  },
  type: 'TextLine',
})

const lines: readonly AbstractLine[] = [textLine, partlyLemmatizedLine]
const text = new Text({ lines })
const words: Word[] = [
  wordFactory.build({
    _id: 'aklu I',
    lemma: ['aklu'],
    homonym: 'I',
  }),
]
const fragmentNumber = 'Test.Fragment'
let container

jest.mock('dictionary/application/WordService')
jest.mock('fragmentarium/application/FragmentService')

const MockFragmentService = FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>
const fragmentServiceMock = new MockFragmentService()
const MockWordService = WordService as jest.Mock<jest.Mocked<WordService>>
const wordServiceMock = new MockWordService()
const updateLemmaAnnotation = jest.fn()

beforeEach(() => {
  wordServiceMock.findAll.mockReset()
  updateLemmaAnnotation.mockReset()
})

function renderLemmatizer(textToEdit = text): RenderResult {
  return render(
    <InitializeLemmatizer
      text={textToEdit}
      museumNumber={fragmentNumber}
      wordService={wordServiceMock}
      fragmentService={fragmentServiceMock}
      updateAnnotation={updateLemmaAnnotation}
    />,
  )
}

const setup = async () => {
  wordServiceMock.findAll.mockResolvedValue(words)
  container = renderLemmatizer().container
  await screen.findByText('aklu I')
}

it('displays the annotation tool', async () => {
  await setup()
  expect(container).toMatchSnapshot()
})

it('selects another token when clicking token wrapper', async () => {
  await setup()
  fireEvent.click(screen.getByText('aklu I'))
  expect(screen.getByText('2: kur')).toBeVisible()
})
it('displays the existing lemmas', async () => {
  await setup()
  expect(screen.getByText('aklu I')).toBeVisible()
})
it('loads existing lemmas', async () => {
  await setup()
  expect(wordServiceMock.findAll).toBeCalledWith(
    ['aklu I'],
    expect.any(AbortSignal),
  )
})

it('preserves a missing dictionary ID in the lemmatizer', async () => {
  wordServiceMock.findAll.mockResolvedValue([])
  renderLemmatizer()
  expect(
    await screen.findByText('aklu I (unresolved dictionary entry)'),
  ).toBeVisible()
  expect(updateLemmaAnnotation).not.toHaveBeenCalled()
})

it('treats a legacy token with no lemma field as unannotated', async () => {
  const legacyToken = { ...token }
  Reflect.deleteProperty(legacyToken, 'uniqueLemma')
  const line = new TextLine({ ...partlyLemmatizedLine, content: [legacyToken] })
  wordServiceMock.findAll.mockResolvedValue([])
  renderLemmatizer(new Text({ lines: [line] }))

  expect(await screen.findByText('Empty')).toBeVisible()
  expect(wordServiceMock.findAll).toHaveBeenCalledWith(
    [],
    expect.any(AbortSignal),
  )
})

it('retries the dictionary load after a save without resubmitting the annotations', async () => {
  await setup()
  const replacement = wordFactory.build({
    _id: 'Replacement I',
    lemma: ['Replacement'],
    homonym: 'I',
  })
  wordServiceMock.searchLemma.mockResolvedValue([replacement])
  wordServiceMock.findAll.mockRejectedValueOnce(new Error('Dictionary offline'))
  updateLemmaAnnotation.mockResolvedValue(
    fragmentFactory.build({}, { associations: { text: new Text({ lines }) } }),
  )

  fireEvent.change(screen.getByLabelText('edit-token-lemmas'), {
    target: { value: 'Replacement' },
  })
  fireEvent.click(await screen.findByText('Replacement'))
  fireEvent.click(screen.getByLabelText('save-updates'))
  expect(
    await screen.findByText(
      'Lemmatization was saved, but the dictionary could not reload. Retry loading the dictionary.',
    ),
  ).toBeVisible()
  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

  expect(await screen.findByText('aklu I')).toBeVisible()
  expect(wordServiceMock.findAll).toHaveBeenCalledTimes(3)
  expect(updateLemmaAnnotation).toHaveBeenCalledTimes(1)
})

it('aborts an in-progress dictionary load on unmount', () => {
  const { promise, reject } = Promise.withResolvers<readonly Word[]>()
  wordServiceMock.findAll.mockReturnValue(promise)
  const { unmount } = renderLemmatizer()
  const signal = wordServiceMock.findAll.mock.calls[0][1]
  unmount()

  expect(signal?.aborted).toBe(true)
  reject(signal?.reason)
})
