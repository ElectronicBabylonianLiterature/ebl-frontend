import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import WordReferences from 'dictionary/ui/display/WordReferences'
import { groupWordReferences } from 'dictionary/ui/display/WordReferenceList'
import { cslDataFactory } from 'test-support/bibliography-fixtures'
import { ReferenceDto } from 'bibliography/domain/referenceDto'

function referenceDto(
  documentId: string,
  year: number,
  family: string,
  pages: string,
  notes: string,
): ReferenceDto {
  return {
    id: documentId,
    type: 'DISCUSSION',
    pages,
    notes,
    linesCited: [],
    document: cslDataFactory.build({
      id: documentId,
      author: [{ family, given: 'A.' }],
      issued: { 'date-parts': [[year]] },
    }),
  }
}

const references = [
  referenceDto('mayer2022', 2022, 'Mayer', '291', 'Read *abu*.'),
  referenceDto('soden1959', 1959, 'Soden', '12', ''),
  referenceDto('mayer2022', 2022, 'Mayer', '295', 'Another note.'),
]

test('groups references by work, newest first', () => {
  expect(
    groupWordReferences(references).map((group) =>
      group.map((reference) => reference.pages),
    ),
  ).toEqual([['291', '295'], ['12']])
})

test('sorts references without a year last', () => {
  const undated = { ...references[1], id: 'undated', document: null }
  expect(
    groupWordReferences([undated, references[0]]).map((group) => group[0].id),
  ).toEqual(['mayer2022', 'undated'])
})

test('shows the notes inline and leaves them out of the popover', async () => {
  render(<WordReferences references={references} />, { wrapper: MemoryRouter })

  const [mayer, soden] = screen.getAllByRole('listitem')
  expect(mayer).toHaveTextContent(
    /Mayer.*: 291: Read abu\.; 295: Another note\./,
  )
  expect(soden).toHaveTextContent(/Soden, 1959: 12/)
  expect(
    screen.getByText(
      'The bibliography was compiled and indexed partly with the use of AI.',
    ),
  ).toBeInTheDocument()

  await userEvent.click(within(mayer).getByText('291'))
  const popover = await screen.findByRole('tooltip')
  expect(popover).not.toHaveTextContent('Read abu.')
})

test('shows the note of a work cited once', async () => {
  render(<WordReferences references={[references[0]]} />, {
    wrapper: MemoryRouter,
  })

  expect(screen.getByRole('listitem')).toHaveTextContent(/: Read abu\.$/)
  await userEvent.click(screen.getByText(/Mayer/))
  expect(await screen.findByRole('tooltip')).not.toHaveTextContent('Read abu.')
})
