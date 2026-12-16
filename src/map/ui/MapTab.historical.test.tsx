import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import fetchMock from 'jest-fetch-mock'
import { rawHistoricalMap } from 'map/testSupport/historicalMap.testSupport'
import {
  CURRENT_LOCATION_TEST_ID,
  makeFragmentService,
  makeProvenance,
  renderMapTab,
  resetMapMocks,
  mockAddSource,
} from 'map/ui/MapTab.testSupport'

jest.mock('maplibre-gl')

const previous = process.env.REACT_APP_ENABLE_HISTORICAL_MAPS

beforeEach(() => {
  resetMapMocks()
  fetchMock.resetMocks()
})

afterEach(() => {
  if (previous === undefined)
    delete process.env.REACT_APP_ENABLE_HISTORICAL_MAPS
  else process.env.REACT_APP_ENABLE_HISTORICAL_MAPS = previous
})

it('keeps the catalog out of the default map experience', async () => {
  delete process.env.REACT_APP_ENABLE_HISTORICAL_MAPS
  fetchMock.mockResponse('{}')
  renderMapTab(makeFragmentService([makeProvenance()]))
  await screen.findByRole('button', { name: 'Inspect Babylon' })
  expect(
    screen.queryByRole('button', { name: 'Historical maps' }),
  ).not.toBeInTheDocument()
  expect(
    fetchMock.mock.calls.some(([request]) =>
      String(request).endsWith('/catalog.json'),
    ),
  ).toBe(false)
})

it('retries a missing catalog and keeps a restored historical plan in the map link', async () => {
  process.env.REACT_APP_ENABLE_HISTORICAL_MAPS = 'true'
  let catalogRequests = 0
  fetchMock.mockResponse(async (request) => {
    if (!request.url.endsWith('/catalog.json')) return '{}'
    catalogRequests += 1
    return catalogRequests === 1
      ? { status: 404 }
      : JSON.stringify([rawHistoricalMap])
  })
  renderMapTab(
    makeFragmentService([makeProvenance()]),
    '/tools/map?mv=1&historical=example-plan&historicalOpacity=65',
  )
  await userEvent.click(
    await screen.findByRole('button', { name: 'Historical maps' }),
  )
  await userEvent.click(
    await screen.findByRole('button', { name: 'Retry catalog' }),
  )
  const slider = await screen.findByRole('slider', { name: 'Opacity' })
  expect(slider).toHaveAttribute('aria-valuetext', '65%')
  expect(screen.getByText('Loading historical map tiles…')).toBeVisible()
  expect(mockAddSource).toHaveBeenCalledWith(
    'ebl-historical-map-example-plan',
    expect.objectContaining({ type: 'raster' }),
  )
  fireEvent.change(slider, { target: { value: '38' } })
  await waitFor(() =>
    expect(screen.getByTestId(CURRENT_LOCATION_TEST_ID)).toHaveTextContent(
      'historical=example-plan&historicalOpacity=38',
    ),
  )
  fireEvent.change(slider, { target: { value: '0' } })
  await userEvent.click(
    screen.getByRole('button', { name: 'Close Historical maps' }),
  )
  expect(screen.getByText('Historical overlay · Example site')).toBeVisible()
  expect(
    screen.getByText('Historical overlay hidden at 0% opacity.'),
  ).toBeVisible()
  await userEvent.click(screen.getByText('Source and accuracy'))
  expect(screen.getByText(rawHistoricalMap.attribution)).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Measure' }))
  const measure = within(screen.getByRole('region', { name: 'Measure' }))
  await userEvent.click(
    measure.getByRole('button', { name: 'Add point at map center' }),
  )
  expect(measure.getByRole('status')).toHaveTextContent('Add 1 more point.')
  expect(screen.getByText('Historical overlay · Example site')).toBeVisible()
  await userEvent.click(screen.getByRole('button', { name: 'Historical maps' }))
  expect(
    screen.queryByRole('region', { name: 'Measure' }),
  ).not.toBeInTheDocument()
  expect(screen.getByRole('slider', { name: 'Opacity' })).toHaveAttribute(
    'aria-valuetext',
    '0%',
  )
  fireEvent.change(screen.getByRole('combobox', { name: 'Historical map' }), {
    target: { value: '' },
  })
  await waitFor(() =>
    expect(screen.getByTestId(CURRENT_LOCATION_TEST_ID)).not.toHaveTextContent(
      'historical=',
    ),
  )
  await userEvent.click(screen.getByRole('button', { name: 'Measure' }))
  expect(
    within(screen.getByRole('region', { name: 'Measure' })).getByRole('status'),
  ).toHaveTextContent('Add 1 more point.')
})

it('reports an unavailable link with the panel closed and allows clearing it directly', async () => {
  process.env.REACT_APP_ENABLE_HISTORICAL_MAPS = 'true'
  fetchMock.mockResponse(async (request) =>
    request.url.endsWith('/catalog.json')
      ? JSON.stringify([rawHistoricalMap])
      : '{}',
  )
  renderMapTab(
    makeFragmentService([makeProvenance()]),
    '/tools/map?mv=1&historical=retired-map',
  )
  const notice = await screen.findByText(
    /historical map in this link is unavailable/,
  )
  expect(notice).toBeVisible()
  expect(
    screen.queryByRole('combobox', { name: 'Historical map' }),
  ).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Historical maps' }))
  const selector = screen.getByRole('combobox', { name: 'Historical map' })
  expect(selector).toHaveDisplayValue('Unavailable map from link')
  await userEvent.selectOptions(selector, '')
  expect(notice).toBeEmptyDOMElement()
  expect(screen.getByTestId(CURRENT_LOCATION_TEST_ID)).not.toHaveTextContent(
    'historical=',
  )
})
