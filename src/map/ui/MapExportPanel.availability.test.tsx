import React from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { saveAs } from 'file-saver'
import MapExportPanel from 'map/ui/MapExportPanel'
import {
  type MapExportContext,
  exportDataStatuses,
  toExportRows,
} from 'map/domain/mapExportData'
import type { FragmentMapDataState } from 'map/domain/useFragmentMapData'
import { excavationPolygon } from 'test-support/map-fixtures'

jest.mock('file-saver', () => ({ saveAs: jest.fn() }))

beforeEach(jest.clearAllMocks)

async function downloadedText(): Promise<string> {
  const [blob] = (saveAs as jest.Mock).mock.calls[0] as [Blob]
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsText(blob)
  })
}

it.each(['loading', 'error', 'not-configured', 'loaded-empty'] as const)(
  'downloads truthful linked-data values when the site is %s',
  async (status) => {
    const polygon = excavationPolygon({ areaSquareKm: null })
    const sites: FragmentMapDataState['sites'] = new Map([
      ['assur', { status, findspots: [], polygonSummaries: new Map() }],
    ])
    const context: MapExportContext = {
      visualization: 'mapped',
      siteFilter: '',
      shareUrl: 'https://www.ebl.lmu.de/tools/map',
      exportedAt: '2026-10-21T12:00:00.000Z',
      scope: { type: 'selection', polygonId: polygon.polygonId },
      dataStatuses: exportDataStatuses(sites),
    }
    render(
      <MemoryRouter>
        <MapExportPanel
          rows={toExportRows([polygon], sites)}
          scope={context.scope}
          buildContext={() => context}
        />
      </MemoryRouter>,
    )

    expect(
      screen.getByText(/fields are blank when site data is unavailable/),
    ).toBeVisible()
    await userEvent.click(
      screen.getByRole('button', { name: 'Download GeoJSON' }),
    )
    const collection = JSON.parse(await downloadedText())
    const count = status === 'loaded-empty' ? 0 : null
    expect(collection.features[0]).toMatchObject({
      geometry: polygon.geometry,
      properties: {
        dataStatus: status,
        mappedFindspotCount: count,
        accessibleFragmentCount: count,
      },
    })
    expect(collection.metadata.dataStatuses).toEqual({ assur: status })
    expect(collection.metadata.accessNote).toContain(
      'blank linked-data fields mean that site data was unavailable',
    )
    ;(saveAs as jest.Mock).mockClear()
    await userEvent.click(screen.getByRole('button', { name: 'Download CSV' }))
    const values = (await downloadedText()).split('\r\n')[1].split(',')
    expect(values[3]).toBe(status)
    expect(values.slice(5, 7)).toEqual(
      status === 'loaded-empty' ? ['0', '0'] : ['', ''],
    )
  },
)

it('downloads a selected group with consistent GeoJSON and CSV scope', async () => {
  const polygonIds = ['assur-a', 'assur-b']
  const scope = { type: 'selection', polygonIds } as const
  const rows = toExportRows(
    polygonIds.map((polygonId) => excavationPolygon({ polygonId })),
    new Map(),
  )
  const context: MapExportContext = {
    visualization: 'mapped',
    siteFilter: '',
    shareUrl: 'https://www.ebl.lmu.de/tools/map',
    exportedAt: '2026-10-21T12:00:00.000Z',
    scope,
    dataStatuses: {},
  }
  const panel = (exportRows: typeof rows) => (
    <MemoryRouter>
      <MapExportPanel
        rows={exportRows}
        scope={scope}
        buildContext={() => context}
      />
    </MemoryRouter>
  )
  const { rerender } = render(panel([]))
  expect(
    screen.getByText('The selected excavation areas are not ready to export.'),
  ).toHaveAttribute('role', 'status')
  expect(screen.getByRole('button', { name: 'Download CSV' })).toBeDisabled()

  rerender(panel(rows))
  expect(
    screen.getByText('2 selected excavation areas will be exported.'),
  ).toHaveAttribute('role', 'status')
  await userEvent.click(
    screen.getByRole('button', { name: 'Download GeoJSON' }),
  )
  const collection = JSON.parse(await downloadedText())
  expect(collection.metadata.scope).toEqual(scope)
  expect(collection.features.map(({ id }: { id: string }) => id)).toEqual(
    polygonIds,
  )

  jest.clearAllMocks()
  await userEvent.click(screen.getByRole('button', { name: 'Download CSV' }))
  const csvRows = (await downloadedText()).split('\r\n').slice(1)
  expect(csvRows.map((row) => row.split(',').slice(10, 13))).toEqual([
    ['selection', '', 'assur-a'],
    ['selection', '', 'assur-b'],
  ])
})
