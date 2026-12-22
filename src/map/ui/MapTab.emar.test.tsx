import fs from 'fs'
import path from 'path'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fetchMock from 'jest-fetch-mock'
import { downloadExportCsv } from 'map/domain/mapExportDownload'
import {
  CURRENT_LOCATION_TEST_ID,
  makeFragmentService,
  renderMapTab,
  resetMapMocks,
} from 'map/ui/MapTab.testSupport'

jest.mock('maplibre-gl')
jest.mock('map/domain/mapExportDownload', () => ({
  downloadExportCsv: jest.fn(),
  downloadExportGeoJson: jest.fn(),
}))

const EMAR_POLYGON = 'emar-area-m-temple-m1-locus-1-main-room-4386c8188599'

beforeEach(() => {
  resetMapMocks()
  fetchMock.resetMocks()
  fetchMock.mockResponse(
    fs.readFileSync(
      path.resolve(__dirname, '../../../public/map-data/findspots/all.geojson'),
      'utf8',
    ),
  )
})

it('selects a real Emar area from the chooser and writes it to the URL', async () => {
  renderMapTab(makeFragmentService([]))
  const selector = await screen.findByRole('combobox', {
    name: 'Inspect excavation area',
  })
  const emar = await within(selector).findByRole('group', { name: 'Emar' })
  expect(within(emar).getAllByRole('option')).toHaveLength(27)

  await userEvent.selectOptions(selector, EMAR_POLYGON)

  expect(selector).toHaveValue(EMAR_POLYGON)
  expect(screen.getByTestId(CURRENT_LOCATION_TEST_ID)).toHaveTextContent(
    `selected=area%3A${EMAR_POLYGON}`,
  )
  expect(screen.getByRole('region', { name: 'Location details' })).toBeVisible()
})

it('restores an Emar area from a shared URL and exports it', async () => {
  renderMapTab(
    makeFragmentService([]),
    `/tools/map?mv=1&viz=evidence&selected=area%3A${EMAR_POLYGON}`,
  )
  const selector = await screen.findByRole('combobox', {
    name: 'Inspect excavation area',
  })
  await waitFor(() => expect(selector).toHaveValue(EMAR_POLYGON))

  await userEvent.click(screen.getByRole('button', { name: 'Export' }))
  const panel = within(screen.getByRole('region', { name: 'Export' }))
  await userEvent.click(panel.getByRole('button', { name: 'Download CSV' }))
  expect(downloadExportCsv).toHaveBeenCalledWith(
    [expect.objectContaining({ polygonId: EMAR_POLYGON })],
    expect.objectContaining({
      scope: { type: 'selection', polygonId: EMAR_POLYGON },
    }),
  )
})
