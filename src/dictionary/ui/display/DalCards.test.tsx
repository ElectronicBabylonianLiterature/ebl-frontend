import React from 'react'
import { render, screen } from '@testing-library/react'
import DalCards from 'dictionary/ui/display/DalCards'
import { AGI } from 'dictionary/ui/display/WordDisplayAGI'
import { DalRecord } from 'dictionary/domain/Word'

const record: DalRecord = {
  id: 'PN004',
  lemma: '<i>padallu</i>',
  translation: 'ring',
  pos: 'N',
  references: { AHw: '808a', CDA: null },
  bibliography: 'Some <b>book</b><script>alert(1)</script>',
  discussion: '',
  lastEdited: ['2025-01-01', 'W. Sommerfeld'],
  version: 1,
}

test('shows a DAL card with its concordance and a link to DAL', () => {
  render(<DalCards records={[record]} />)

  expect(screen.getByText('padallu')).toBeInTheDocument()
  expect(screen.getByText('new in DAL')).toBeInTheDocument()
  expect(screen.getByText('AHw')).toBeInTheDocument()
  expect(screen.queryByText('CDA')).not.toBeInTheDocument()
  expect(screen.queryByText('Discussion')).not.toBeInTheDocument()
  expect(screen.getByText('book')).toBeInTheDocument()
  expect(screen.getByText(/Some/)).not.toContainHTML('<script>')
  expect(screen.getByText('2025-01-01, W. Sommerfeld')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Open in DAL' })).toHaveAttribute(
    'href',
    'https://dnms.org/dal/p#PN004',
  )
})

test('shows a DAL card whose optional fields are null', () => {
  render(
    <DalCards
      records={[
        {
          id: 'P0345',
          lemma: 'pašāšu',
          translation: 'to anoint',
          pos: null,
          references: null,
          bibliography: null,
          discussion: null,
          lastEdited: null,
          version: null,
        },
      ]}
    />,
  )

  expect(screen.getByText('pašāšu')).toBeInTheDocument()
  expect(screen.queryByText('Bibliography')).not.toBeInTheDocument()
  expect(screen.queryByText('Last edited')).not.toBeInTheDocument()
})

test('shows a DAL card with few data', () => {
  render(
    <DalCards records={[{ id: 'P0344', lemma: 'pašāru', translation: '' }]} />,
  )

  expect(screen.getByText('P0344')).toBeInTheDocument()
  expect(screen.queryByText('new in DAL')).not.toBeInTheDocument()
  expect(screen.queryByText('Last edited')).not.toBeInTheDocument()
})

test('shows the AfO register as a table, newest volume first', () => {
  render(
    <AGI
      AkkadischeGlossareUndIndices={[
        {
          mainWord: 'a',
          note: 'n1',
          reference: 'r1',
          AfO: 'AfO 25',
          agiID: '1',
        },
        {
          mainWord: 'b',
          note: 'n2',
          reference: 'r2',
          AfO: 'AfO 54',
          agiID: '2',
        },
      ]}
    />,
  )

  const rows = screen.getAllByRole('row')
  expect(rows[0]).toHaveTextContent('FormNoteDiscussed inRegister')
  expect(rows[1]).toHaveTextContent('bn2r2AfO 54')
  expect(rows[2]).toHaveTextContent('an1r1AfO 25')
})
