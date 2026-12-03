import React from 'react'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { FindspotService } from 'fragmentarium/application/FindspotService'
import {
  fromFindspotDto,
  toFindspotDto,
} from 'fragmentarium/domain/archaeologyDtos'
import type { FindspotMapLocation } from 'fragmentarium/domain/findspotMapLocation'
import type { Fragment } from 'fragmentarium/domain/fragment'
import Details from 'fragmentarium/ui/info/Details'
import { createDetailsTestContext } from 'fragmentarium/ui/info/Details.testSupport'
import { findspotFactory } from 'test-support/archaeology-fixtures'
import { loadExcavationPolygonIndex } from 'map/domain/excavationPolygonIndex'
import { fragmentFactory } from 'test-support/fragment-fixtures'
import { excavationPolygon } from 'test-support/map-fixtures'
import { waitForSpinnerToBeRemoved } from 'test-support/waitForSpinnerToBeRemoved'

jest.mock('fragmentarium/application/FragmentService')
jest.mock('dossiers/application/DossiersService')
jest.mock('map/domain/excavationPolygonIndex', () => ({
  ...jest.requireActual('map/domain/excavationPolygonIndex'),
  loadExcavationPolygonIndex: jest.fn(),
}))

const loadIndex = loadExcavationPolygonIndex as jest.MockedFunction<
  typeof loadExcavationPolygonIndex
>
const mappedLink = { name: /open in map for uruk/i }
const location: FindspotMapLocation = {
  findspotId: 42,
  siteId: 'URUK',
  siteSlug: 'uruk',
  siteName: 'Uruk',
  polygonIds: ['uruk-a'],
  locationPrecision: 'excavation-area',
  matchMethod: 'curated',
  source: 'Uruk map',
  sourceRevision: '2026-06',
}

function setup() {
  const { fragmentService, dossiersService } = createDetailsTestContext()
  fragmentService.fetchGenres.mockResolvedValue([])
  fragmentService.fetchPeriods.mockResolvedValue([])
  const fetchMapLocation = jest.fn().mockResolvedValue(location)
  const findspotService = new FindspotService({
    fetchMapLocation,
    fetchFindspots: jest.fn(),
    fetchMapData: jest.fn(),
  })

  const view = (fragment: Fragment) => (
    <MemoryRouter>
      <Details
        fragment={fragment}
        fragmentService={fragmentService}
        findspotService={findspotService}
        dossiersService={dossiersService}
        updateGenres={jest.fn()}
        updateScript={jest.fn()}
        updateDate={jest.fn()}
        updateDatesInText={jest.fn()}
      />
    </MemoryRouter>
  )
  return { view, fetchMapLocation }
}

beforeEach(() => {
  loadIndex
    .mockReset()
    .mockResolvedValue(
      new Map([
        ['uruk', [excavationPolygon({ polygonId: 'uruk-a', siteId: 'uruk' })]],
      ]),
    )
})

it('places the map immediately below the provenance and findspot metadata', async () => {
  const { view } = setup()
  render(
    view(
      fragmentFactory.build({ archaeology: { findspotId: 42, siteId: null } }),
    ),
  )

  const provenance = within(
    screen.getByText(/^Provenance:/, { selector: 'li' }),
  )
  const map = await provenance.findByRole('link', mappedLink, { timeout: 5000 })
  const findspot = provenance.getByText('Findspot: -')
  expect(
    findspot.compareDocumentPosition(map) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy()
})

it('hides the preview when updated tablet provenance contradicts the mapping', async () => {
  const { view } = setup()
  const fragment = fragmentFactory.build({
    archaeology: { findspotId: 42, siteId: 'URUK' },
  })
  const { rerender } = render(view(fragment))
  await screen.findByRole('link', mappedLink)

  rerender(
    view(
      fragmentFactory.build({
        number: fragment.number,
        archaeology: { findspotId: 42, siteId: 'NIPPUR' },
      }),
    ),
  )

  expect(screen.queryByRole('link', mappedLink)).not.toBeInTheDocument()
})

it('skips the map lookup when the tablet has an unsupported canonical site', async () => {
  const { view, fetchMapLocation } = setup()
  render(
    view(
      fragmentFactory.build({
        archaeology: { findspotId: 42, siteId: 'NINEVEH' },
      }),
    ),
  )
  await waitForSpinnerToBeRemoved(screen)
  expect(fetchMapLocation).not.toHaveBeenCalled()
  expect(loadIndex).not.toHaveBeenCalled()
  expect(screen.queryByRole('link', mappedLink)).not.toBeInTheDocument()
})

it('keeps legacy tablet metadata usable before canonical site IDs are deployed', async () => {
  const { view, fetchMapLocation } = setup()
  render(view(fragmentFactory.build({ archaeology: { findspotId: 42 } })))

  await waitForSpinnerToBeRemoved(screen)
  expect(screen.getByText('Findspot: -')).toBeInTheDocument()
  expect(fetchMapLocation).not.toHaveBeenCalled()
})

it('skips the preview when the embedded findspot site contradicts the tablet site', async () => {
  const { view, fetchMapLocation } = setup()
  const findspot = fromFindspotDto({
    ...toFindspotDto(findspotFactory.build({ id: 42, plans: [] })),
    siteId: 'NIPPUR',
  })
  render(
    view(
      fragmentFactory.build({
        archaeology: { findspotId: 42, siteId: 'URUK', findspot },
      }),
    ),
  )

  await waitForSpinnerToBeRemoved(screen)
  expect(fetchMapLocation).not.toHaveBeenCalled()
  expect(screen.queryByRole('link', mappedLink)).not.toBeInTheDocument()
})

it('refreshes uncertainty and removes the preview when a findspot is cleared', async () => {
  const { view, fetchMapLocation } = setup()
  const fragment = fragmentFactory.build({
    archaeology: { findspotId: 42, siteId: null },
  })
  const { rerender } = render(view(fragment))
  await screen.findByRole('link', mappedLink)

  rerender(
    view(
      fragmentFactory.build({
        number: fragment.number,
        archaeology: {
          findspotId: 42,
          siteId: null,
          isFindspotUncertain: true,
        },
      }),
    ),
  )
  expect(screen.getByText('Uncertain findspot')).toBeInTheDocument()
  expect(fetchMapLocation).toHaveBeenCalledTimes(1)

  rerender(
    view(
      fragmentFactory.build({
        number: fragment.number,
        archaeology: { findspotId: null },
      }),
    ),
  )
  expect(screen.queryByRole('link', mappedLink)).not.toBeInTheDocument()
})

it('disregards the previous tablet response after navigating to an unmapped tablet', async () => {
  const { view, fetchMapLocation } = setup()
  let resolveFirst!: (result: FindspotMapLocation) => void
  fetchMapLocation
    .mockReturnValueOnce(new Promise((resolve) => (resolveFirst = resolve)))
    .mockResolvedValueOnce(null)
  const { rerender } = render(
    view(
      fragmentFactory.build({ archaeology: { findspotId: 42, siteId: null } }),
    ),
  )
  rerender(
    view(
      fragmentFactory.build({ archaeology: { findspotId: 43, siteId: null } }),
    ),
  )
  await act(async () => resolveFirst(location))

  expect(fetchMapLocation.mock.calls).toEqual([[42], [43]])
  expect(loadIndex).not.toHaveBeenCalled()
  expect(screen.queryByRole('link', mappedLink)).not.toBeInTheDocument()
})

it('keeps tablet metadata visible when the geometry is unavailable', async () => {
  const { view } = setup()
  loadIndex.mockRejectedValueOnce(new Error('offline'))
  render(
    view(
      fragmentFactory.build({ archaeology: { findspotId: 42, siteId: null } }),
    ),
  )

  await waitFor(() => expect(loadIndex).toHaveBeenCalledTimes(1))
  expect(screen.getByText('Findspot: -')).toBeInTheDocument()
  expect(screen.queryByRole('link', mappedLink)).not.toBeInTheDocument()
})
