import React from 'react'
import { column, object, surface } from 'test-support/lines/at'
import { lemmatized } from 'test-support/lines/text-lemmatization'
import { render, RenderResult, screen } from '@testing-library/react'
import Glossary from 'transliteration/ui/Glossary'
import WordService from 'dictionary/application/WordService'
import { Text } from 'transliteration/domain/text'
import { MemoryRouter } from 'react-router-dom'
import { createDictionaryWord } from 'test-support/glossary'
import { DictionaryContext } from 'dictionary/ui/dictionary-context'
import { waitForSpinnerToBeRemoved } from 'test-support/waitForSpinnerToBeRemoved'

jest.mock('dictionary/application/WordService')

async function setup(missing = false): Promise<RenderResult> {
  const [firstLine, secondLine] = lemmatized
  const text = new Text({
    lines: [firstLine, object, surface, column, secondLine],
  })
  const wordService = new (WordService as jest.Mock<WordService>)()
  const findAll = jest
    .spyOn(wordService, 'findAll')
    .mockImplementation((ids) => {
      const words = [...new Set(ids)]
        .filter((id) => !missing || id !== 'hepû II')
        .map((id) => createDictionaryWord(id))
      return Promise.resolve(words)
    })

  const view = render(
    <MemoryRouter>
      <DictionaryContext.Provider value={wordService}>
        <Glossary text={text} wordService={wordService} />
      </DictionaryContext.Provider>
    </MemoryRouter>,
  )
  await waitForSpinnerToBeRemoved(screen)
  expect(findAll).toHaveBeenCalledWith(
    expect.arrayContaining(['hepû I']),
    expect.any(AbortSignal),
  )
  return view
}

test('Glossary snapshot', async () => {
  const view = await setup()
  await screen.findByText('Glossary')
  expect(view.container).toMatchSnapshot()
})

test('retains unresolved lemma IDs without crashing the glossary', async () => {
  await setup(true)
  expect(await screen.findByText('Glossary')).toBeVisible()
  expect(
    screen.getByText('hepû II (unresolved dictionary entry)'),
  ).toBeVisible()
  expect(screen.queryByText("Something's gone wrong.")).not.toBeInTheDocument()
})
