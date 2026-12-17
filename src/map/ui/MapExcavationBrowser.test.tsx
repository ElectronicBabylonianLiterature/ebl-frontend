import React from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import MapExcavationBrowser from 'map/ui/MapExcavationBrowser'
import type { ExcavationPolygon } from 'map/domain/excavationPolygonIndex'

const polygon: ExcavationPolygon = {
  polygonId: 'uruk-area-1',
  siteId: 'uruk',
  name: 'Eanna',
  bounds: null,
  areaSquareKm: null,
  geometry: { type: 'Polygon', coordinates: [] },
}

it('omits the selector when no validated polygon data is available', () => {
  render(
    <MapExcavationBrowser
      polygonIndex={new Map()}
      selectedId={null}
      onSelect={jest.fn()}
    />,
  )
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
})

it('offers known site names and passes area identity and the focus trigger', async () => {
  const onSelect = jest.fn()
  const { rerender } = render(
    <MapExcavationBrowser
      polygonIndex={new Map([['uruk', [polygon]]])}
      selectedId={null}
      onSelect={onSelect}
    />,
  )
  const select = screen.getByRole('combobox', {
    name: 'Inspect excavation area',
  })
  expect(screen.getByRole('group', { name: 'Uruk' })).toBeInTheDocument()
  await userEvent.selectOptions(select, 'uruk-area-1')
  expect(onSelect).toHaveBeenCalledWith('uruk-area-1', select)
  rerender(
    <MapExcavationBrowser
      polygonIndex={new Map([['uruk', [polygon]]])}
      selectedId="uruk-area-1"
      onSelect={onSelect}
    />,
  )
  expect(select).toHaveValue('uruk-area-1')
  fireEvent.change(select, { target: { value: '' } })
  expect(onSelect).toHaveBeenCalledTimes(1)
})

it('uses preserved identifiers if a site or area name is unavailable', () => {
  render(
    <MapExcavationBrowser
      polygonIndex={new Map([['unknown', [{ ...polygon, name: null }]]])}
      selectedId={null}
      onSelect={jest.fn()}
    />,
  )
  expect(screen.getByRole('group', { name: 'unknown' })).toBeInTheDocument()
  expect(
    screen.getByRole('option', { name: 'uruk-area-1' }),
  ).toBeInTheDocument()
})

it('points to the chooser when the clicked area overlaps others', () => {
  const overlapping = ['uruk-area-1', 'uruk-area-2', 'uruk-area-3']
  const index = new Map([
    [
      'uruk',
      overlapping.map((polygonId, position) => ({
        ...polygon,
        polygonId,
        name: position === 2 ? null : `Area ${position + 1}`,
      })),
    ],
  ])
  const { rerender } = render(
    <MapExcavationBrowser
      polygonIndex={index}
      selectedId="uruk-area-1"
      onSelect={jest.fn()}
      overlappingIds={overlapping}
    />,
  )
  const note = screen.getByRole('status')
  expect(note).toHaveTextContent(
    '3 areas overlap where you clicked: Area 1, Area 2, uruk-area-3. Choose another one in this list.',
  )
  expect(screen.getByRole('combobox')).toHaveAttribute(
    'aria-describedby',
    note.id,
  )

  rerender(
    <MapExcavationBrowser
      polygonIndex={index}
      selectedId="uruk-area-1"
      onSelect={jest.fn()}
      overlappingIds={['uruk-area-1', 'missing-area']}
    />,
  )
  expect(screen.getByRole('status')).toHaveTextContent(
    '2 areas overlap where you clicked: Area 1, missing-area.',
  )

  for (const [selectedId, overlappingIds] of [
    [null, overlapping],
    ['other', overlapping],
    ['uruk-area-1', ['uruk-area-1']],
  ] as const) {
    rerender(
      <MapExcavationBrowser
        polygonIndex={index}
        selectedId={selectedId}
        onSelect={jest.fn()}
        overlappingIds={overlappingIds}
      />,
    )
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(screen.getByRole('combobox')).not.toHaveAttribute('aria-describedby')
  }
})
