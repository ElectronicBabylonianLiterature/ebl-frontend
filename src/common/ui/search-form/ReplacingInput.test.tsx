import React, { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import ReplacingInput from 'common/ui/search-form/ReplacingInput'
import replaceTransliteration from 'fragmentarium/domain/replaceTransliteration'

const replace = (text: string) =>
  replaceTransliteration(text, true, false, false)

function Wrapper({ initial }: { initial: string }): JSX.Element {
  const [value, setValue] = useState(initial)
  return (
    <ReplacingInput
      aria-label="word"
      value={value}
      replace={replace}
      onChange={setValue}
    />
  )
}

it.each([
  ['at the end', '', 'sz|', 'š|'],
  ['at the beginning', 'sarru', 'sz|arru', 'š|arru'],
  ['in the middle', 'sarrutu', 'sarruu|tu', 'sarrū|tu'],
  ['at a second change of the vowel', 'sarrūtu', 'sarrūu|tu', 'sarrû|tu'],
  ['when the value stays the same', 'ša', 'sz|a', 'š|a'],
  ['when nothing is replaced', 'saru', 'sar|ru', 'sar|ru'],
])('keeps the cursor %s', (_name, initial, typed, expected) => {
  render(<Wrapper initial={initial} />)
  const input = screen.getByLabelText<HTMLInputElement>('word')
  const [before, after] = typed.split('|')
  const cursor = before.length
  fireEvent.change(input, {
    target: {
      value: `${before}${after}`,
      selectionStart: cursor,
      selectionEnd: cursor,
    },
  })
  const { value, selectionStart } = input
  expect(
    `${value.slice(0, selectionStart ?? 0)}|${value.slice(selectionStart ?? 0)}`,
  ).toEqual(expected)
})
