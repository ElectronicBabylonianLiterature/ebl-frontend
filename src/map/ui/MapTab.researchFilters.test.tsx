import fs from 'fs'
import path from 'path'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fetchMock from 'jest-fetch-mock'
import type { FindspotService } from 'fragmentarium/application/FindspotService'
import { findspotMapDataDto } from 'test-support/map-fixtures'
import {
  CURRENT_LOCATION_TEST_ID,
  makeFragmentService,
  makeProvenance,
  renderMapTab,
  resetMapMocks,
} from 'map/ui/MapTab.testSupport'

jest.mock('maplibre-gl')

const POLYGON = 'assur-bb6i-3d76dc1e02af'
const EMAR_POLYGON = 'emar-area-m-temple-m1-locus-1-main-room-4386c8188599'
const ROUTE = `/tools/map?mv=1&selected=area%3A${POLYGON}`
const geometry = fs.readFileSync(
  path.resolve(__dirname, '../../../public/map-data/findspots/all.geojson'),
  'utf8',
)

function openMap(
  route = ROUTE,
  fetchGenres = jest.fn().mockResolvedValue([['ARCHIVAL']]),
) {
  const fragmentService = {
    ...makeFragmentService([makeProvenance()]),
    fetchGenres,
  }
  const records: Record<string, ReturnType<typeof findspotMapDataDto>[]> = {
    assur: [findspotMapDataDto({ polygonIds: [POLYGON] })],
    emar: [
      findspotMapDataDto({
        findspotId: 5104,
        siteId: 'EMAR',
        siteName: 'Emar',
        polygonIds: [EMAR_POLYGON],
        matchMethod: 'curated',
      }),
    ],
  }
  const fetchMapData = jest.fn((site: string) =>
    Promise.resolve(records[site] ?? []),
  )
  renderMapTab(fragmentService, route, {
    fetchMapData,
  } as unknown as FindspotService)
  return fetchMapData
}

async function openFilters() {
  await userEvent.click(
    await screen.findByRole('button', { name: 'Research filters' }),
  )
}

beforeEach(() => {
  resetMapMocks()
  fetchMock.resetMocks()
  fetchMock.mockResponse(geometry)
})

it('applies a single cohort after editing multiple fields and preserves the selected area', async () => {
  const request = openMap()
  await openFilters()
  await screen.findByRole('option', { name: 'ARCHIVAL' })
  expect(request).toHaveBeenCalledTimes(5)

  await userEvent.selectOptions(
    screen.getByLabelText('Script period'),
    'Middle Assyrian',
  )
  await userEvent.selectOptions(
    screen.getByLabelText('Period modifier'),
    'Late',
  )
  await userEvent.selectOptions(screen.getByLabelText('Genre'), 'ARCHIVAL')
  expect(request).toHaveBeenCalledTimes(5)
  await userEvent.click(screen.getByRole('button', { name: 'Apply filters' }))

  await waitFor(() => expect(request).toHaveBeenCalledTimes(10))
  expect(request).toHaveBeenCalledWith('assur', expect.any(AbortSignal), {
    scriptPeriod: 'Middle Assyrian',
    scriptPeriodModifier: 'Late',
    genre: 'ARCHIVAL',
  })
  expect(screen.getByTestId(CURRENT_LOCATION_TEST_ID)).toHaveTextContent(
    'genre=ARCHIVAL',
  )
  expect(screen.getByTestId(CURRENT_LOCATION_TEST_ID)).toHaveTextContent(
    POLYGON,
  )
  expect(
    await screen.findByText(/4 accessible records across 5 of 5 sites/),
  ).toBeVisible()
})

it('blocks an obsolete shared genre until the user applies the remaining valid period', async () => {
  const request = openMap(
    ROUTE + '&scriptPeriod=Middle+Assyrian&genre=Obsolete',
  )
  await openFilters()
  expect(await screen.findByLabelText('Genre')).toHaveAttribute(
    'aria-invalid',
    'true',
  )
  expect(request).not.toHaveBeenCalled()
  await userEvent.selectOptions(screen.getByLabelText('Genre'), '')
  await userEvent.click(screen.getByRole('button', { name: 'Apply filters' }))
  await waitFor(() => expect(request).toHaveBeenCalledTimes(5))
  expect(request).toHaveBeenCalledWith('assur', expect.any(AbortSignal), {
    scriptPeriod: 'Middle Assyrian',
  })
})

it('offers a retry when polygon geometry is unavailable', async () => {
  fetchMock.mockResponseOnce('', { status: 503 })
  const request = openMap()
  await openFilters()
  expect(
    await screen.findByText(/Matching record counts are unavailable/),
  ).toBeVisible()
  expect(request).not.toHaveBeenCalled()
  await userEvent.click(
    screen.getByRole('button', { name: 'Retry coverage geometry' }),
  )
  expect(
    await screen.findByText(/4 accessible records across 5 of 5 sites/),
  ).toBeVisible()
})

it('recovers the genre choices after a transient authority failure', async () => {
  const fetchGenres = jest
    .fn()
    .mockRejectedValueOnce(new Error('Unavailable'))
    .mockResolvedValue([['ARCHIVAL']])
  openMap(ROUTE, fetchGenres)
  await openFilters()
  expect(
    await screen.findByText('The genre authority is unavailable.'),
  ).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Retry genres' }))
  expect(await screen.findByRole('option', { name: 'ARCHIVAL' })).toBeVisible()
  expect(fetchGenres).toHaveBeenCalledTimes(2)
})
