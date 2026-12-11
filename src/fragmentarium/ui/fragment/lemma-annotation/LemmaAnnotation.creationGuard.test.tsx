import React, { act } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MemorySession from 'auth/Session'
import SessionContext from 'auth/SessionContext'
import WordService from 'dictionary/application/WordService'
import Word from 'dictionary/domain/Word'
import FragmentService from 'fragmentarium/application/FragmentService'
import { Fragment } from 'fragmentarium/domain/fragment'
import LemmaAnnotation, {
  LemmaAnnotatorProps,
} from 'fragmentarium/ui/fragment/lemma-annotation/LemmaAnnotation'
import {
  createEditableTokens,
  mockWord,
  text,
} from 'fragmentarium/ui/fragment/lemma-annotation/LemmaAnnotation.testSupport'
import ProperNounCreationPanel from 'fragmentarium/ui/fragment/lemma-annotation/ProperNounCreationPanel'
import { LemmaOption } from 'fragmentarium/ui/lemmatization/lemmaOptions'
import { fragment } from 'test-support/test-fragment'

jest.mock('dictionary/application/WordService')
jest.mock('fragmentarium/application/FragmentService')

const wordService = new (WordService as jest.Mock<jest.Mocked<WordService>>)()
const fragmentService = new (FragmentService as jest.Mock<
  jest.Mocked<FragmentService>
>)()

it('blocks proper noun creation until an uncertain tablet save is checked', async () => {
  const tokens = createEditableTokens()
  tokens[0].updateLemmas([new LemmaOption(mockWord)])
  const pending = Promise.withResolvers<Fragment>()
  const updateAnnotation = jest.fn(() => pending.promise)
  fragmentService.reloadFragment.mockResolvedValue(
    Fragment.create({ ...fragment, text }),
  )

  const props: LemmaAnnotatorProps = {
    text,
    editableTokens: tokens,
    museumNumber: 'A.38',
    wordService,
    fragmentService,
    setText: jest.fn(),
    updateAnnotation,
  }
  render(
    <SessionContext.Provider value={new MemorySession(['create:proper_nouns'])}>
      <LemmaAnnotation {...props} />
    </SessionContext.Provider>,
  )

  const creationAction = /Create a new proper noun for/
  const menu = screen.getByRole('button', { name: 'Open token actions' })
  await userEvent.click(screen.getByLabelText('save-updates'))
  await userEvent.click(menu)
  expect(screen.queryByText(creationAction)).not.toBeInTheDocument()

  await act(async () => {
    pending.reject(new TypeError('Network response lost'))
    await pending.promise.catch(() => undefined)
  })
  expect(screen.queryByText(creationAction)).not.toBeInTheDocument()
  expect(wordService.createProperNoun).not.toHaveBeenCalled()
  expect(updateAnnotation).toHaveBeenCalledTimes(1)

  await userEvent.click(
    await screen.findByRole('button', { name: 'Check tablet and keep edits' }),
  )
  await userEvent.click(menu)
  expect(screen.getByText(creationAction)).toBeVisible()
})

it('blocks an open creation form if tablet saving becomes unavailable', async () => {
  wordService.searchLemma.mockResolvedValue([])
  const onCreated = jest.fn<void, [Word]>()
  const onClose = jest.fn<void, []>()
  const panel = (tabletSaveBlocked: boolean): JSX.Element => (
    <ProperNounCreationPanel
      wordService={wordService}
      onClose={onClose}
      onCreated={onCreated}
      tabletSaveBlocked={tabletSaveBlocked}
    />
  )
  const { rerender } = render(panel(false))
  const input = screen.getByLabelText('properNoun-input')
  fireEvent.change(input, { target: { value: 'New Name' } })
  fireEvent.change(screen.getByLabelText('properNoun-type-select'), {
    target: { value: 'DN' },
  })
  const create = screen.getByLabelText('save-properNoun-creation')
  expect(create).toBeEnabled()

  rerender(panel(true))
  expect(create).toBeDisabled()
  await userEvent.click(create)
  expect(wordService.createProperNoun).not.toHaveBeenCalled()
  expect(onCreated).not.toHaveBeenCalled()
  expect(input).toHaveValue('New Name')
})
