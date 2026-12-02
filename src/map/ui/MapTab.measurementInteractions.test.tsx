import fs from 'fs'
import path from 'path'
import { act, screen, within } from '@testing-library/react'
import fetchMock from 'jest-fetch-mock'
import userEvent from '@testing-library/user-event'
import { EXCAVATION_AREA_FILL_LAYER_ID } from 'map/domain/mapLayerIds'
import { MAP_STYLE_URL } from 'map/maplibre/mapBackgroundError'
import {
  makeFragmentService,
  makeProvenance,
  mockCanvas,
  mockEaseTo,
  mockGetClusterExpansionZoom,
  mockQueryRenderedFeatures,
  renderMapTab,
  resetMapMocks,
  triggerMapEvent,
} from 'map/ui/MapTab.testSupport'

jest.mock('maplibre-gl')

const CANONICAL_POLYGON_ASSET = fs.readFileSync(
  path.resolve(__dirname, '../../../public/map-data/findspots/all.geojson'),
  'utf8',
)

describe('MapTab measurement interaction ownership', () => {
  const clusterIdProperty = 'cluster_id'
  beforeEach(() => {
    resetMapMocks()
    fetchMock.resetMocks()
    fetchMock.mockResponse(CANONICAL_POLYGON_ASSET)
  })

  it('closes the measurement tool panel when its map background becomes unavailable', async () => {
    renderMapTab(makeFragmentService([makeProvenance()]))
    await userEvent.click(
      await screen.findByRole('button', { name: 'Measure' }),
    )
    expect(screen.getByRole('region', { name: 'Measure' })).toBeVisible()

    act(() => {
      triggerMapEvent('error', {
        error: { url: MAP_STYLE_URL, message: 'Background unavailable' },
      })
    })

    expect(screen.getByText(/The map background is unavailable/)).toBeVisible()
    expect(
      screen.queryByRole('region', { name: 'Measure' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Measure' }),
    ).not.toBeInTheDocument()
  })

  it('measures a click without expanding clusters or selecting areas', async () => {
    renderMapTab(makeFragmentService([makeProvenance()]))
    mockCanvas.style.cursor = 'pointer'
    await userEvent.click(
      await screen.findByRole('button', { name: 'Measure' }),
    )
    expect(mockCanvas).toHaveStyle({ cursor: '' })

    mockQueryRenderedFeatures.mockReturnValue([
      {
        id: 'area-1',
        properties: { [clusterIdProperty]: 42 },
        geometry: { type: 'Point', coordinates: [44, 33] },
      },
    ])
    act(() => {
      triggerMapEvent('click', {
        point: { x: 10, y: 20 },
        lngLat: { lng: 44, lat: 33 },
      })
      triggerMapEvent(
        'click',
        { point: { x: 10, y: 20 } },
        EXCAVATION_AREA_FILL_LAYER_ID,
      )
    })

    expect(
      within(screen.getByRole('region', { name: 'Measure' })).getByRole(
        'status',
      ),
    ).toHaveTextContent('Add 1 more point.')
    expect(mockGetClusterExpansionZoom).not.toHaveBeenCalled()
    expect(mockEaseTo).not.toHaveBeenCalled()
    expect(
      screen.queryByRole('region', { name: 'Location details' }),
    ).not.toBeInTheDocument()
  })
})

it('clears keyboard-added points before Escape dismisses the measurement tool panel', async () => {
  resetMapMocks()
  fetchMock.resetMocks()
  fetchMock.mockResponse(CANONICAL_POLYGON_ASSET)
  renderMapTab(makeFragmentService([makeProvenance()]))
  await userEvent.click(await screen.findByRole('button', { name: 'Measure' }))
  const measure = within(screen.getByRole('region', { name: 'Measure' }))
  const addPoint = measure.getByRole('button', {
    name: 'Add point at map center',
  })
  await userEvent.click(addPoint)
  const undoPoint = screen.getByRole('button', { name: 'Undo point' })
  expect(addPoint).toHaveFocus()
  expect(undoPoint).toBeEnabled()
  expect(
    within(screen.getByRole('region', { name: 'Measure' })).getByRole('status'),
  ).toHaveTextContent('Add 1 more point.')
  await userEvent.keyboard('{Escape}')
  expect(
    within(screen.getByRole('region', { name: 'Measure' })).getByRole('status'),
  ).toHaveTextContent('Select points on the map to measure a distance.')
  expect(addPoint).toHaveFocus()
  expect(undoPoint).toBeDisabled()
  await userEvent.keyboard('{Escape}')
  expect(
    screen.queryByRole('region', { name: 'Measure' }),
  ).not.toBeInTheDocument()
})

it('keeps Legend Escape independent and honors two-step Escape on the unit switch', async () => {
  resetMapMocks()
  fetchMock.resetMocks()
  fetchMock.mockResponse(CANONICAL_POLYGON_ASSET)
  renderMapTab(makeFragmentService([makeProvenance()]))
  await userEvent.click(await screen.findByRole('button', { name: 'Measure' }))
  const measure = within(screen.getByRole('region', { name: 'Measure' }))
  await userEvent.click(
    measure.getByRole('button', { name: 'Add point at map center' }),
  )
  const legend = await screen.findByRole('button', { name: 'Legend' })
  await userEvent.click(legend)
  await userEvent.keyboard('{Escape}')
  expect(legend).toHaveAttribute('aria-expanded', 'false')
  expect(measure.getByRole('status')).toHaveTextContent('Add 1 more point.')
  const units = measure.getByLabelText('Imperial units')
  await userEvent.click(units)
  await userEvent.keyboard('{Escape}')
  expect(units).toHaveFocus()
  expect(measure.getByRole('status')).toHaveTextContent('Select points')
  await userEvent.keyboard('{Escape}')
  expect(
    screen.queryByRole('region', { name: 'Measure' }),
  ).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Measure' })).toHaveFocus()
})

it('clears and then closes from the canvas without closing on key repeat', async () => {
  resetMapMocks()
  fetchMock.resetMocks()
  fetchMock.mockResponse(CANONICAL_POLYGON_ASSET)
  renderMapTab(makeFragmentService([makeProvenance()]))
  await userEvent.click(await screen.findByRole('button', { name: 'Measure' }))
  const measure = within(screen.getByRole('region', { name: 'Measure' }))
  await userEvent.click(
    measure.getByRole('button', { name: 'Add point at map center' }),
  )
  const escape = (repeat = false): void => {
    act(() =>
      mockCanvas.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Escape',
          repeat,
          cancelable: true,
        }),
      ),
    )
  }
  escape()
  expect(measure.getByRole('status')).toHaveTextContent('Select points')
  escape(true)
  expect(screen.getByRole('region', { name: 'Measure' })).toBeVisible()
  escape()
  expect(
    screen.queryByRole('region', { name: 'Measure' }),
  ).not.toBeInTheDocument()
})
