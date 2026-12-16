import React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import ProperNounCorrectionPanel from 'fragmentarium/ui/fragment/lemma-annotation/ProperNounCorrectionPanel'
import { wordFactory } from 'test-support/word-fixtures'

const word = wordFactory.build({
  _id: 'Sin-naṣir I',
  lemma: ['Sin-naṣir'],
  namedEntityTags: ['PN'],
})
const corrected = { ...word, lemma: ['Sîn-nāṣir'] }

function setup(correctProperNoun = jest.fn().mockResolvedValue(corrected)) {
  const onCorrected = jest.fn()
  render(
    <ProperNounCorrectionPanel
      word={word}
      wordService={{ correctProperNoun }}
      onClose={jest.fn()}
      onCorrected={onCorrected}
    />,
  )
  const input = screen.getByLabelText('Correct existing personal name')
  const save = screen.getByRole('button', { name: 'Save correction' })
  return { correctProperNoun, onCorrected, input, save }
}

it('normalizes the corrected spelling without replacing the dictionary ID', async () => {
  const { correctProperNoun, onCorrected, input, save } = setup()
  expect(save).toBeDisabled()
  fireEvent.change(input, { target: { value: 'Si\u0302n-nāṣir' } })
  fireEvent.click(save)
  await waitFor(() => expect(onCorrected).toHaveBeenCalledWith(corrected))
  expect(correctProperNoun).toHaveBeenCalledWith(
    'Sin-naṣir I',
    'Sin-naṣir',
    'Sîn-nāṣir',
  )
})

it('retains the input when a correction conflicts', async () => {
  const { input, save, onCorrected } = setup(
    jest.fn().mockRejectedValue(new Error('Entry already exists')),
  )
  fireEvent.change(input, { target: { value: 'Sîn-nāṣir' } })
  fireEvent.click(save)
  expect(await screen.findByText('Entry already exists')).toBeVisible()
  expect(input).toHaveValue('Sîn-nāṣir')
  expect(save).toBeEnabled()
  expect(onCorrected).not.toHaveBeenCalled()
})

it('ignores a form submission with the original spelling', () => {
  const { input, correctProperNoun } = setup()
  fireEvent.submit(input)
  expect(correctProperNoun).not.toHaveBeenCalled()
})
