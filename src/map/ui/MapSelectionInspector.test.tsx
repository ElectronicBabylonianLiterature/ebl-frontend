import React, { useEffect, useRef } from 'react'
import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import type { ExcavationPolygonIndex } from 'map/domain/excavationPolygonIndex'
import MapSelectionInspector from 'map/ui/MapSelectionInspector'
import useMapResearchSelection from 'map/ui/useMapResearchSelection'
import { excavationPolygon } from 'test-support/map-fixtures'

const UNNAMED = excavationPolygon({ name: undefined })
const NAMED = excavationPolygon({ polygonId: 'assur-b', name: 'Area B' })
const INDEX: ExcavationPolygonIndex = new Map([['assur', [UNNAMED, NAMED]]])

function Harness({
  focusInspector,
  group = false,
  missingArea = false,
}: {
  readonly focusInspector?: boolean
  readonly group?: boolean
  readonly missingArea?: boolean
}): JSX.Element {
  const searchContainer = useRef<HTMLDivElement>(null)
  const research = useMapResearchSelection(searchContainer, '')
  const { selectArea, selectAreas } = research
  useEffect(() => {
    if (group)
      selectAreas(
        [UNNAMED.polygonId, missingArea ? 'missing' : NAMED.polygonId],
        document.body,
        false,
      )
    else if (focusInspector === undefined) selectArea(UNNAMED.polygonId)
    else selectArea(UNNAMED.polygonId, document.body, focusInspector)
  }, [focusInspector, group, missingArea, selectArea, selectAreas])
  return (
    <MemoryRouter>
      <MapSelectionInspector
        research={research}
        provenances={[]}
        polygonIndex={INDEX}
        renderAreaDetails={() => null}
      />
    </MemoryRouter>
  )
}

it('announces an unnamed area generically when the inspector is not focused', async () => {
  render(<Harness focusInspector={false} />)
  expect(
    await screen.findByText(
      'Showing details for the selected excavation area.',
    ),
  ).toHaveAttribute('role', 'status')
  expect(screen.getByRole('region', { name: 'Location details' })).toBeVisible()
})

it('focuses the inspector instead of announcing when area selection uses defaults', async () => {
  render(<Harness />)
  const inspector = await screen.findByRole('region', {
    name: 'Location details',
  })
  expect(within(inspector).getByRole('heading')).toHaveFocus()
  expect(screen.queryByText(/^Showing details for /)).not.toBeInTheDocument()
})

it('announces and lists both grouped areas without stealing focus', async () => {
  render(<Harness group />)

  expect(
    await screen.findByText('Showing 2 selected excavation areas.'),
  ).toHaveAttribute('role', 'status')
  const list = screen.getByRole('list', { name: 'Selected excavation areas' })
  expect(
    within(list)
      .getAllByRole('listitem')
      .map((item) => item.textContent),
  ).toEqual([UNNAMED.polygonId, NAMED.name])
  expect(
    screen.getByRole('heading', { name: 'Excavation areas' }),
  ).not.toHaveFocus()
})

it('does not announce or show a partial group while an area is missing', async () => {
  render(<Harness group missingArea />)

  expect(
    await screen.findByText(
      'The selected location is not available in the current site list.',
    ),
  ).toBeVisible()
  expect(screen.getByRole('status')).toBeEmptyDOMElement()
  expect(
    screen.queryByRole('list', { name: 'Selected excavation areas' }),
  ).not.toBeInTheDocument()
})
