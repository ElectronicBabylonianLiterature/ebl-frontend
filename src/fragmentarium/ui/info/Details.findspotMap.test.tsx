import React from 'react'
import { act, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { FindspotService } from 'fragmentarium/application/FindspotService'
import {
  fromFindspotDto,
  toFindspotDto,
} from 'fragmentarium/domain/archaeologyDtos'
import { Fragment } from 'fragmentarium/domain/fragment'
import {
  location,
  setup,
} from 'fragmentarium/ui/info/Details.findspotMap.testSupport'
import TabletFindspotMap from 'fragmentarium/ui/info/TabletFindspotMap'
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

it.each([undefined, { findspotId: 42 }])(
  'keeps tablet metadata usable without canonical site IDs (%j)',
  async (archaeology) => {
    const { view, fetchMapLocation } = setup()
    render(view(new Fragment({ ...fragmentFactory.build(), archaeology })))

    await waitForSpinnerToBeRemoved(screen)
    expect(screen.getByText('Findspot: -')).toBeInTheDocument()
    expect(fetchMapLocation).not.toHaveBeenCalled()
  },
)

it.each([
  [42, 'NIPPUR'],
  [43, 'URUK'],
])('skips a contradictory embedded findspot (%s, %s)', async (id, siteId) => {
  const { view, fetchMapLocation } = setup()
  const findspot = fromFindspotDto({
    ...toFindspotDto(findspotFactory.build({ id, plans: [] })),
    siteId,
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

it('hides already loaded geometry when the preview receives a different findspot', async () => {
  const service = new FindspotService({
    fetchMapLocation: jest
      .fn()
      .mockResolvedValueOnce(location)
      .mockResolvedValue(null),
    fetchFindspots: jest.fn(),
    fetchMapData: jest.fn(),
  })
  const preview = (findspotId: number): JSX.Element => (
    <MemoryRouter>
      <TabletFindspotMap findspotId={findspotId} findspotService={service} />
    </MemoryRouter>
  )
  const { rerender } = render(preview(42))
  await screen.findByRole('link', mappedLink)

  rerender(preview(43))
  expect(screen.queryByRole('link', mappedLink)).not.toBeInTheDocument()
})

it.each(['lookup', 'geometry'] as const)(
  'disregards the previous tablet when %s is pending during navigation',
  async (pending) => {
    const { view, fetchMapLocation } = setup()
    let release!: () => void
    if (pending === 'lookup') {
      fetchMapLocation.mockReturnValueOnce(
        new Promise((resolve) => {
          release = () => resolve(location)
        }),
      )
    } else {
      const index = await loadIndex()
      loadIndex.mockClear().mockReturnValueOnce(
        new Promise((resolve) => {
          release = () => resolve(index)
        }),
      )
    }
    fetchMapLocation.mockImplementation((id) =>
      Promise.resolve(id === 42 ? location : null),
    )
    const { rerender } = render(
      view(
        fragmentFactory.build({
          archaeology: { findspotId: 42, siteId: null },
        }),
      ),
    )
    if (pending === 'geometry')
      await waitFor(() => expect(loadIndex).toHaveBeenCalledTimes(1))
    rerender(
      view(
        fragmentFactory.build({
          archaeology: { findspotId: 43, siteId: null },
        }),
      ),
    )
    await act(async () => release())

    expect(fetchMapLocation.mock.calls).toEqual([[42], [43]])
    expect(loadIndex).toHaveBeenCalledTimes(pending === 'lookup' ? 0 : 1)
    expect(screen.queryByRole('link', mappedLink)).not.toBeInTheDocument()
  },
)

it.each(['unavailable', 'missing'] as const)(
  'keeps tablet metadata visible when geometry is %s',
  async (problem) => {
    const { view } = setup()
    if (problem === 'unavailable')
      loadIndex.mockRejectedValueOnce(new Error('offline'))
    else loadIndex.mockResolvedValueOnce(new Map())
    render(
      view(
        fragmentFactory.build({
          archaeology: { findspotId: 42, siteId: null },
        }),
      ),
    )

    await waitFor(() => expect(loadIndex).toHaveBeenCalledTimes(1))
    expect(screen.getByText('Findspot: -')).toBeInTheDocument()
    expect(screen.queryByRole('link', mappedLink)).not.toBeInTheDocument()
  },
)
