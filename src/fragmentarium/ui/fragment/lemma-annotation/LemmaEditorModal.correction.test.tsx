import React, { act } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SessionContext from 'auth/SessionContext'
import MemorySession from 'auth/Session'
import LemmaEditorModal from 'fragmentarium/ui/fragment/lemma-annotation/LemmaEditorModal'
import WordService from 'dictionary/application/WordService'
import EditableToken from 'fragmentarium/ui/fragment/linguistic-annotation/EditableToken'
import { kurToken } from 'test-support/test-tokens'
import { wordFactory } from 'test-support/word-fixtures'
import { LemmaOption } from 'fragmentarium/ui/lemmatization/lemmaOptions'

jest.mock('dictionary/application/WordService')

const wordServiceMock = new (WordService as jest.Mock<
  jest.Mocked<WordService>
>)()
const mockCallbacks = {
  handleChange: jest.fn(),
  selectNextToken: jest.fn(),
  selectPreviousToken: jest.fn(),
  autofillLemmas: jest.fn(),
  saveUpdates: jest.fn(),
  onResetCurrent: jest.fn(),
  onMouseEnter: jest.fn(),
  onMouseLeave: jest.fn(),
  onMultiApply: jest.fn(),
  onMultiReset: jest.fn(),
  onProperNounCreated: jest.fn(),
  onProperNounCorrected: jest.fn(),
}

it.each(['Cancel', 'Save correction'])(
  'reaches correction from the focused lemma field and restores focus after %s',
  async (closeAction) => {
    const name = wordFactory.build({
      _id: 'Original I',
      lemma: ['Original'],
      namedEntityTags: ['PN'],
    })
    const token = new EditableToken(kurToken, 0, 0, 0, [
      new LemmaOption(name),
    ]).select()
    const keyboard = userEvent.setup()
    render(
      <SessionContext.Provider value={new MemorySession(['write:words'])}>
        <LemmaEditorModal
          token={token}
          title="Lemma Editor"
          process={null}
          isDirty={false}
          wordService={wordServiceMock}
          {...mockCallbacks}
        />
      </SessionContext.Provider>,
    )

    const opener = screen.getByRole('button', {
      name: 'Correct personal name Original',
    })
    expect(
      screen.getByRole('combobox', { name: 'edit-token-lemmas' }),
    ).toHaveFocus()
    await keyboard.tab()
    expect(
      screen.getByRole('button', { name: 'Open token actions' }),
    ).toHaveFocus()
    await keyboard.tab()
    expect(opener).toHaveFocus()
    await keyboard.keyboard('{Enter}')
    const field = screen.getByLabelText('Correct existing personal name')
    expect(field).toHaveFocus()

    if (closeAction === 'Save correction') {
      wordServiceMock.correctProperNoun.mockResolvedValueOnce({
        ...name,
        lemma: ['Corrected'],
      })
      await keyboard.clear(field)
      await keyboard.type(field, 'Corrected')
      await keyboard.tab()
    }
    await keyboard.tab()
    expect(screen.getByRole('button', { name: closeAction })).toHaveFocus()
    await keyboard.keyboard('{Enter}')
    expect(
      screen.getByRole('button', { name: 'Correct personal name Original' }),
    ).toHaveFocus()
  },
)

it('keeps a reopened correction draft when an earlier save completes', async () => {
  const name = wordFactory.build({
    _id: 'Original I',
    lemma: ['Original'],
    namedEntityTags: ['PN'],
  })
  const first = new EditableToken(kurToken, 0, 0, 0, [new LemmaOption(name)])
  const second = new EditableToken(kurToken, 1, 1, 0, [new LemmaOption(name)])
  const session = new MemorySession(['write:words'])
  const editor = (selected: EditableToken) => (
    <SessionContext.Provider value={session}>
      <LemmaEditorModal
        token={selected}
        title="Lemma Editor"
        process={null}
        isDirty={false}
        wordService={wordServiceMock}
        {...mockCallbacks}
      />
    </SessionContext.Provider>
  )
  const corrected = { ...name, lemma: ['First'] }
  const { promise, resolve } = Promise.withResolvers<typeof corrected>()
  wordServiceMock.correctProperNoun.mockReturnValueOnce(promise)
  mockCallbacks.onProperNounCorrected.mockClear()
  const { rerender } = render(editor(first))

  const openCorrection = () =>
    userEvent.click(
      screen.getByRole('button', { name: 'Correct personal name Original' }),
    )
  await openCorrection()
  fireEvent.change(screen.getByLabelText('Correct existing personal name'), {
    target: { value: 'First' },
  })
  await userEvent.click(screen.getByRole('button', { name: 'Save correction' }))

  rerender(editor(second))
  await openCorrection()
  fireEvent.change(screen.getByLabelText('Correct existing personal name'), {
    target: { value: 'Second draft' },
  })
  await act(async () => resolve(corrected))

  expect(mockCallbacks.onProperNounCorrected).toHaveBeenCalledWith(corrected)
  expect(screen.getByLabelText('Correct existing personal name')).toHaveValue(
    'Second draft',
  )
})
