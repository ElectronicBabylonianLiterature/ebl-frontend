import React from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import MesZlSection from 'signs/ui/display/MesZlSection'
import { MesZlKap2Entry } from 'signs/domain/Sign'
import { noKap2 } from 'signs/ui/display/useMesZlKap2'

it('renders nothing without either chapter', () => {
  const { container } = render(
    <MemoryRouter>
      <MesZlSection kap3="" kap2={noKap2} />
    </MemoryRouter>,
  )
  expect(container).toBeEmptyDOMElement()
})

const appendixHead = '2. Anhang: Weitere bei Fossey vorhandene Zeichen'
const appendix = [
  {
    number: '2. Anhang p1080 n35104',
    text: `${appendixHead}\np1080 n35104) LAK n85. Cf Krebernik.`,
  },
  {
    number: '2. Anhang p121 n3884',
    text: `${appendixHead}\np121 n3884) Siehe oben n585.`,
  },
]
const entry = { number: '579', text: '579\t𒊺\t**— ŠE —**\nErster Eintrag.' }

function renderKap2(
  entries: MesZlKap2Entry[],
  appendixEntries: MesZlKap2Entry[],
): void {
  render(
    <MemoryRouter>
      <MesZlSection
        kap3=""
        kap2={{
          entries: { status: 'loaded', data: entries },
          appendix: { status: 'loaded', data: appendixEntries },
        }}
      />
    </MemoryRouter>,
  )
}

it('shows the 2. Anhang after the Kapitel II entries, under one heading', async () => {
  renderKap2([entry], appendix)
  const heading = await screen.findByRole('heading', { name: appendixHead })
  expect(screen.getAllByRole('heading', { name: appendixHead })).toHaveLength(1)
  const first = await screen.findByText('Erster Eintrag.')
  const paragraph = await screen.findByText(/p1080 n35104\) LAK n85\./)
  expect(
    first.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
  expect(
    heading.compareDocumentPosition(paragraph) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
  expect(screen.queryByRole('link', { name: 'n85' })).not.toBeInTheDocument()
  expect(await screen.findByRole('link', { name: 'n585' })).toHaveAttribute(
    'href',
    '/tools/signs?listsName=MZL&listsNumber=585',
  )
})

it('shows the Kapitel II entries as they come, whatever their number', async () => {
  renderKap2([{ number: '2. Anhang p1 n1', text: 'p1 n1\tKopf\nInhalt.' }], [])
  expect(await screen.findByText('Inhalt.')).toBeVisible()
  expect(screen.queryByRole('heading', { level: 3 })).not.toBeInTheDocument()
})

it('shows only the 2. Anhang for a sign without MesZL entry', async () => {
  renderKap2([], appendix)
  expect(
    await screen.findByRole('heading', { name: appendixHead }),
  ).toBeVisible()
  expect(screen.getByRole('region', { name: 'MesZL' })).toBeVisible()
  expect(screen.queryByRole('tab')).not.toBeInTheDocument()
  expect(await screen.findByText(/p121 n3884\)/)).toBeVisible()
})

it('names the 2. Anhang if its paragraphs have no heading', async () => {
  renderKap2(
    [],
    [
      { number: '2. Anhang p1 n1', text: 'p1 n1) Text.\nZweite.' },
      { number: '2. Anhang p2 n2', text: 'p2 n2) Einzeilig.' },
    ],
  )
  expect(
    await screen.findByRole('heading', { level: 3, name: '2. Anhang' }),
  ).toBeVisible()
  expect(await screen.findByText('p1 n1) Text.')).toBeVisible()
  expect(screen.getByText('Zweite.')).toBeVisible()
  expect(await screen.findByText('p2 n2) Einzeilig.')).toBeVisible()
})
