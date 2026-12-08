import React from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { requireFindspotMapLocation } from 'fragmentarium/domain/findspotMapLocation'
import TabletFindspotMapPreview from 'fragmentarium/ui/info/TabletFindspotMapPreview'
import type { ExcavationPolygon } from 'map/domain/excavationPolygonIndex'
import { unionBoundingBoxes } from 'map/domain/mapGeometry'
import { parseMapUrlState } from 'map/domain/mapUrlState'

const FIRST: ExcavationPolygon = {
  polygonId: 'assur-area-1',
  siteId: 'assur',
  name: 'First area',
  bounds: [43.25, 35.45, 43.251, 35.451],
  areaSquareKm: 0.01,
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [43.25, 35.45],
        [43.251, 35.45],
        [43.251, 35.451],
        [43.25, 35.45],
      ],
    ],
  },
}
const SECOND: ExcavationPolygon = {
  polygonId: 'assur-area-2',
  siteId: 'assur',
  name: 'Second area',
  bounds: [43.252, 35.45, 43.255, 35.451],
  areaSquareKm: 0.02,
  geometry: {
    type: 'MultiPolygon',
    coordinates: [
      [
        [
          [43.252, 35.45],
          [43.253, 35.45],
          [43.253, 35.451],
          [43.252, 35.45],
        ],
      ],
      [
        [
          [43.254, 35.45],
          [43.255, 35.45],
          [43.255, 35.451],
          [43.254, 35.45],
        ],
      ],
    ],
  },
}

function MapPage(): JSX.Element {
  return <h1>Findspot Map</h1>
}

function BackButton(): JSX.Element {
  const navigate = useNavigate()
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Back to tablet
    </button>
  )
}

function renderPreview(
  polygons: readonly ExcavationPolygon[] = [FIRST],
  isFindspotUncertain = false,
  overrides: Partial<
    React.ComponentProps<typeof TabletFindspotMapPreview>
  > = {},
  preserveBackButton = false,
): void {
  const location = requireFindspotMapLocation(
    {
      findspotId: 1,
      siteId: 'ASSUR',
      siteName: 'Aššur',
      polygonIds: polygons.map((polygon) => polygon.polygonId),
      locationPrecision: 'excavation-area',
      matchMethod: 'curated',
      source: 'Assur Tafeln.ods',
      sourceRevision: '2026-07-27',
    },
    1,
  )
  const bounds = unionBoundingBoxes(polygons.map((polygon) => polygon.bounds))
  if (!bounds) throw new Error('Missing fixture bounds')

  render(
    <MemoryRouter>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <TabletFindspotMapPreview
                location={location}
                polygons={polygons}
                context={[FIRST, SECOND]}
                bounds={bounds}
                isFindspotUncertain={isFindspotUncertain}
                {...overrides}
              />
              <button>Next action</button>
            </>
          }
        />
        <Route
          path="/tools/map"
          element={
            <>
              <MapPage />
              {!preserveBackButton && <BackButton />}
            </>
          }
        />
      </Routes>
      {preserveBackButton && <BackButton />}
    </MemoryRouter>,
  )
}

it.each([{ polygons: [] }, { bounds: [43.25, 35.45, 43.25, 35.45] as const }])(
  'omits a preview with no drawable selection: %j',
  (overrides) => {
    renderPreview([FIRST], false, overrides)
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  },
)

it('keeps the selection visible when a neighboring shape has unsupported geometry', () => {
  renderPreview([FIRST], false, {
    context: [
      { ...SECOND, geometry: { type: 'Point', coordinates: [43.252, 35.45] } },
    ],
  })
  expect(screen.getAllByTestId('tablet-findspot-highlight')).toHaveLength(1)
})

it('omits contextual polygons with invalid bounds', () => {
  renderPreview([FIRST], false, {
    context: [{ ...SECOND, bounds: [43.252, 35.45, Infinity, 35.451] }],
  })

  expect(screen.getAllByTestId('tablet-findspot-highlight')).toHaveLength(1)
  expect(screen.queryByText('Nearby excavation areas')).not.toBeInTheDocument()
})

it('displays the mapped area, site, precision, and attribution', () => {
  renderPreview()

  const link = screen.getByRole('link', { name: 'Open in map for Aššur' })
  expect(link).toHaveAttribute(
    'href',
    '/tools/map?mv=1&selected=area%3Aassur-area-1',
  )
  expect(link).toHaveAccessibleDescription(
    'Excavation-area precision Nearby excavation areas',
  )
  expect(
    within(link).getByRole('img', {
      name: 'Aššur, 1 highlighted excavation area',
    }),
  ).toBeInTheDocument()
  expect(within(link).getByText('eBL map data')).toBeInTheDocument()
  expect(within(link).getByText('Nearby excavation areas')).toBeVisible()
  expect(within(link).queryByText('Uncertain findspot')).not.toBeInTheDocument()
})

it('draws and links all associated areas while surfacing findspot uncertainty', () => {
  renderPreview([FIRST, SECOND], true)

  const graphic = screen.getByRole('img', {
    name: 'Aššur, 2 highlighted excavation areas',
  })
  const paths = within(graphic).getAllByTestId('tablet-findspot-highlight')
  expect(paths).toHaveLength(2)
  expect(paths[0]).toHaveAttribute('d', expect.stringMatching(/^M.*Z$/))
  expect(paths[1]).toHaveAttribute('d', expect.stringMatching(/^M.*ZM.*Z$/))

  const link = screen.getByRole<HTMLAnchorElement>('link', {
    name: 'Open in map for Aššur',
  })
  expect(link).toHaveAccessibleDescription(
    'Excavation-area precision 2 mapped areas Uncertain findspot',
  )
  expect(
    within(link).queryByText('Nearby excavation areas'),
  ).not.toBeInTheDocument()
  expect(parseMapUrlState(new URL(link.href).search).selection).toEqual({
    type: 'excavation-areas',
    polygonIds: [FIRST.polygonId, SECOND.polygonId],
  })
})

it('uses one keyboard stop and restores focus after a keyboard round trip', async () => {
  renderPreview()

  const link = screen.getByRole('link', { name: 'Open in map for Aššur' })
  await userEvent.tab()
  expect(link).toHaveFocus()
  await userEvent.tab()
  expect(screen.getByRole('button', { name: 'Next action' })).toHaveFocus()
  await userEvent.tab({ shift: true })
  await userEvent.keyboard('{Enter}')

  expect(screen.getByRole('heading', { name: 'Findspot Map' })).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Back to tablet' }))

  expect(screen.getByRole('link')).toHaveFocus()
  await userEvent.tab()
  expect(screen.getByRole('button', { name: 'Next action' })).toHaveFocus()
})

it('lets a researcher open the full map by clicking the graphic', async () => {
  renderPreview()

  await userEvent.click(screen.getByRole('img'))

  expect(screen.getByRole('heading', { name: 'Findspot Map' })).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Back to tablet' }))
  expect(
    screen.getByRole('link', { name: 'Open in map for Aššur' }),
  ).not.toHaveFocus()
})

it('keeps existing focus when returning to the tablet', async () => {
  renderPreview([FIRST], false, {}, true)

  await userEvent.tab()
  expect(
    screen.getByRole('link', { name: 'Open in map for Aššur' }),
  ).toHaveFocus()
  await userEvent.keyboard('{Enter}')
  const back = screen.getByRole('button', { name: 'Back to tablet' })
  await userEvent.click(back)

  expect(screen.getByRole('link')).toBeVisible()
  expect(back).toHaveFocus()
})
