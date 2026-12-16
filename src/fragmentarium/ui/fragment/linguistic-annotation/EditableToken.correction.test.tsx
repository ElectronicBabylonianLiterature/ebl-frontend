import React from 'react'
import { render, screen } from '@testing-library/react'
import EditableToken from 'fragmentarium/ui/fragment/linguistic-annotation/EditableToken'
import { LemmaOption } from 'fragmentarium/ui/lemmatization/lemmaOptions'
import { wordFactory } from 'test-support/word-fixtures'
import { kurToken } from 'test-support/test-tokens'

it('preserves pending annotations and identity when a personal name is corrected', () => {
  const word = wordFactory.build({
    _id: 'Sin-naṣir I',
    lemma: ['Sin-naṣir'],
    homonym: 'I',
    namedEntityTags: ['PN'],
  })
  const token = new EditableToken(kurToken, 0, 0, 0, [new LemmaOption(word)])
  token.updateLemmas([new LemmaOption(word), new LemmaOption('unresolved I')])
  expect(token.refreshDictionaryWord({ ...word, lemma: ['Sîn-nāṣir'] })).toBe(
    true,
  )
  expect(token.isDirty).toBe(true)
  expect(token.lemmas.map((lemma) => lemma.value)).toEqual([
    'Sin-naṣir I',
    'unresolved I',
  ])
  render(<token.DisplayLemmas />)
  expect(screen.getByText('Sîn-nāṣir I')).toBeVisible()
  expect(
    screen.getByText('unresolved I (unresolved dictionary entry)'),
  ).toBeVisible()
})
