import React from 'react'
import { render, screen } from '@testing-library/react'
import EditableToken from 'fragmentarium/ui/fragment/linguistic-annotation/EditableToken'
import { saveLemmaAnnotations } from 'fragmentarium/ui/fragment/lemma-annotation/saveLemmaAnnotations'
import { LemmaOption } from 'fragmentarium/ui/lemmatization/lemmaOptions'
import {
  flattenSearchFormState,
  initializeSearchFormState,
} from 'fragmentarium/ui/SearchForm.state'
import {
  LemmaProvenance,
  LemmatizableToken,
} from 'transliteration/domain/token'
import { kurToken } from 'test-support/test-tokens'
import { wordFactory } from 'test-support/word-fixtures'
import { fragmentFactory } from 'test-support/fragment-fixtures'

const lemma = new LemmaOption(wordFactory.build({ _id: 'mātu I' }))
const machine: LemmaProvenance = { source: 'MACHINE', run: 'pipeline-0.1' }

function editableToken(lemmaProvenance?: LemmaProvenance): EditableToken {
  const token: LemmatizableToken = { ...kurToken, lemmaProvenance }
  return new EditableToken(token as typeof kurToken, 0, 1, 2, [lemma])
}

async function save(token: EditableToken): Promise<jest.Mock> {
  const update = jest.fn().mockResolvedValue(fragmentFactory.build())
  await saveLemmaAnnotations([token], update)
  return update
}

test('A confirmed machine lemma is sent unchanged', async () => {
  const token = editableToken(machine)
  token.confirmMachineLemma()

  expect(token.isDirty).toBe(true)
  expect(token.isUncheckedMachineLemma).toBe(false)
  expect((await save(token)).mock.calls[0][0]).toEqual({
    2: { 1: ['mātu I'] },
  })
})

test('Resetting a token withdraws the confirmation', async () => {
  const token = editableToken(machine)
  token.confirmMachineLemma()
  token.updateLemmas(null)

  expect(token.isDirty).toBe(false)
  expect((await save(token)).mock.calls[0][0]).toEqual({})
})

test.each([undefined, { source: 'MACHINE_REVIEWED' } as const])(
  'There is nothing to confirm for %o',
  (provenance) => {
    const token = editableToken(provenance)
    token.confirmMachineLemma()

    expect(token.isDirty).toBe(false)
  },
)

test('An unchecked machine lemma is marked in the editor', () => {
  const token = editableToken(machine)
  render(<token.DisplayLemmas />)

  expect(screen.getByText('Machine')).toBeInTheDocument()
})

test('The lemma origin is part of the search query', () => {
  const state = initializeSearchFormState({ lemmaSource: 'MACHINE' })

  expect(flattenSearchFormState(state)).toMatchObject({
    lemmaSource: 'MACHINE',
  })
})
