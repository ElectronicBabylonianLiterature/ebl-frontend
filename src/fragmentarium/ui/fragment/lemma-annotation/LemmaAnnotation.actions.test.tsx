import React, { act } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LemmaAnnotation, {
  LemmaAnnotatorProps,
  LineLemmaAnnotations,
} from 'fragmentarium/ui/fragment/lemma-annotation/LemmaAnnotation'
import EditableToken from 'fragmentarium/ui/fragment/linguistic-annotation/EditableToken'
import WordService from 'dictionary/application/WordService'
import FragmentService from 'fragmentarium/application/FragmentService'
import { Fragment } from 'fragmentarium/domain/fragment'
import { fragment } from 'test-support/test-fragment'
import { ApiError } from 'http/ApiClient'
import { wordFactory } from 'test-support/word-fixtures'
import { LemmaOption } from 'fragmentarium/ui/lemmatization/lemmaOptions'
import {
  createEditableTokens,
  mockWord,
  text,
} from 'fragmentarium/ui/fragment/lemma-annotation/LemmaAnnotation.testSupport'

jest.mock('dictionary/application/WordService')
jest.mock('fragmentarium/application/FragmentService')

const wordServiceMock = new (WordService as jest.Mock<
  jest.Mocked<WordService>
>)()
const fragmentServiceMock = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()
const updateAnnotation = jest.fn<
  Promise<Fragment>,
  [LineLemmaAnnotations, (() => void)?]
>()

let editableTokens: EditableToken[]
let annotationRef: React.RefObject<LemmaAnnotation>

function renderAnnotation(tokens: EditableToken[] = editableTokens): void {
  const props: LemmaAnnotatorProps = {
    wordService: wordServiceMock,
    text,
    editableTokens: tokens,
    museumNumber: 'A.38',
    fragmentService: fragmentServiceMock,
    setText: jest.fn(),
    updateAnnotation,
  }
  render(<LemmaAnnotation {...props} ref={annotationRef} />)
}

async function lemmatizeActiveToken(): Promise<void> {
  fireEvent.change(screen.getByLabelText('edit-token-lemmas'), {
    target: { value: 'mock' },
  })
  await userEvent.click(await screen.findByText('mockLemma'))
}

async function chooseAction(action: RegExp): Promise<void> {
  await userEvent.click(screen.getByLabelText('Open token actions'))
  const item = screen.getByText(action)
  await userEvent.hover(item)
  await userEvent.click(item)
}

beforeEach(() => {
  updateAnnotation.mockReset()
  editableTokens = createEditableTokens()
  annotationRef = React.createRef<LemmaAnnotation>()
  wordServiceMock.searchLemma.mockResolvedValue([mockWord])
})

it('applies the lemmas to all instances of the token', async () => {
  renderAnnotation()
  await userEvent.click(screen.getByText('kur'))
  await lemmatizeActiveToken()

  await chooseAction(/Update all instances of/)

  const [ra, kur, brokenKur] = editableTokens
  expect(ra.isDirty).toBe(false)
  expect(kur.lemmas.map((lemma) => lemma.value)).toEqual(['mockLemma'])
  expect(brokenKur.lemmas.map((lemma) => lemma.value)).toEqual(['mockLemma'])
  expect(brokenKur.isPending).toBe(false)
})

it('resets all instances of the token', async () => {
  renderAnnotation()
  await userEvent.click(screen.getByText('kur'))
  await lemmatizeActiveToken()
  await chooseAction(/Update all instances of/)

  await chooseAction(/Reset all instances of/)

  expect(editableTokens.map((token) => token.isDirty)).toEqual([
    false,
    false,
    false,
  ])
})

it('resets the current token', async () => {
  renderAnnotation()
  await lemmatizeActiveToken()
  expect(editableTokens[0].isDirty).toBe(true)

  await userEvent.click(screen.getByLabelText('reset-current-token'))

  expect(editableTokens[0].isDirty).toBe(false)
})

it('clears the lemmas when the editor reports no selection', async () => {
  renderAnnotation()
  await lemmatizeActiveToken()

  act(() => annotationRef.current?.editHandlers.handleChange(null))

  expect(editableTokens[0].lemmas).toEqual([])
})

it('ignores a created proper noun without an id', async () => {
  renderAnnotation()

  act(() =>
    annotationRef.current?.onCreateProperNoun(wordFactory.build({ _id: '' })),
  )

  expect(updateAnnotation).not.toHaveBeenCalled()
  expect(editableTokens[0].isDirty).toBe(false)
})

it('explains when there are no lemmatizable tokens', async () => {
  renderAnnotation([])

  expect(screen.getByText('No Lemmatizable Tokens Found')).toBeVisible()
})

it('refreshes both visible occurrences after repeated corrections without discarding pending edits', async () => {
  const word = wordFactory.build({
    _id: 'Original I',
    lemma: ['Original'],
    homonym: 'I',
    namedEntityTags: ['PN'],
  })
  const [unrelated, active, inactive] = editableTokens
  active.initialLemmas = [new LemmaOption(word)]
  inactive.initialLemmas = [new LemmaOption(word)]
  unrelated.newLemmas = [new LemmaOption('unresolved I')]
  renderAnnotation()
  await userEvent.click(screen.getByText('kur'))
  const rows = screen
    .getAllByRole('row')
    .filter((row) => within(row).queryByText('Original I'))
  expect(rows).toHaveLength(2)
  const annotation = annotationRef.current

  for (const spelling of ['First', 'Second']) {
    act(() =>
      annotation?.editHandlers.onProperNounCorrected({
        ...word,
        lemma: [spelling],
      }),
    )
    rows.forEach((row) => {
      expect(within(row).getByText(`${spelling} I`)).toBeVisible()
    })
  }
  expect(inactive.lemmas.map((lemma) => lemma.value)).toEqual([word._id])
  expect(unrelated.isDirty).toBe(true)
  expect(unrelated.lemmas.map((lemma) => lemma.value)).toEqual(['unresolved I'])
})

it('retains pending annotations and enables retry after a save rejects', async () => {
  updateAnnotation.mockRejectedValueOnce(new ApiError('Save failed', {}, 400))
  renderAnnotation()
  await lemmatizeActiveToken()
  await userEvent.click(screen.getByLabelText('save-updates'))

  expect(await screen.findByText('Save failed')).toBeVisible()
  expect(screen.getByLabelText('save-updates')).toBeEnabled()
  expect(editableTokens[0].isDirty).toBe(true)
  expect(editableTokens[0].lemmas.map((lemma) => lemma.value)).toEqual([
    'mockLemma',
  ])
})

it('reports a committed save separately from a failed response refresh', async () => {
  updateAnnotation.mockImplementationOnce((_annotations, acknowledged) => {
    acknowledged?.()
    return Promise.reject(new Error('Response could not be loaded'))
  })
  renderAnnotation()
  await lemmatizeActiveToken()
  await userEvent.click(screen.getByLabelText('save-updates'))

  expect(
    await screen.findByText(
      'Lemmatization was saved, but refreshing failed. Reload the tablet before retrying.',
    ),
  ).toBeVisible()
  expect(editableTokens[0].isDirty).toBe(true)
  expect(screen.getByLabelText('save-updates')).toBeDisabled()
  act(() => annotationRef.current?.saveUpdates())
  expect(updateAnnotation).toHaveBeenCalledTimes(1)
  act(() => annotationRef.current?.autofillLemmas())
  expect(fragmentServiceMock.collectLemmaSuggestions).not.toHaveBeenCalled()
  expect(editableTokens[0].isDirty).toBe(true)
})

it('keeps unsaved edits and allows retry when a fresh check finds unchanged text', async () => {
  updateAnnotation.mockRejectedValueOnce(new ApiError('Unavailable', {}, 503))
  fragmentServiceMock.reloadFragment.mockResolvedValueOnce(
    Fragment.create({ ...fragment, text }),
  )
  renderAnnotation()
  await lemmatizeActiveToken()
  await userEvent.click(screen.getByLabelText('save-updates'))
  await userEvent.click(
    await screen.findByRole('button', { name: 'Check tablet and keep edits' }),
  )
  expect(screen.getByLabelText('save-updates')).toBeEnabled()
  expect(editableTokens[0].lemmas.map(({ value }) => value)).toEqual([
    'mockLemma',
  ])
  expect(updateAnnotation).toHaveBeenCalledTimes(1)
})

it.each([
  new TypeError('Network response lost'),
  new ApiError('No response status', {}),
  new ApiError('Request timed out', {}, 408),
  new ApiError('Refresh failed', {}, 500),
])(
  'requires a reload when the save outcome is uncertain (%s)',
  async (error) => {
    updateAnnotation.mockRejectedValueOnce(error)
    renderAnnotation()
    await lemmatizeActiveToken()
    await userEvent.click(screen.getByLabelText('save-updates'))

    expect(
      await screen.findByText(
        'The lemmatization save could not be confirmed. Reload the tablet before retrying.',
      ),
    ).toBeVisible()
    expect(screen.getByLabelText('save-updates')).toBeDisabled()
    expect(editableTokens[0].isDirty).toBe(true)
  },
)
