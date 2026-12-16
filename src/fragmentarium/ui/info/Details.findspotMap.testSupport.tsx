import React from 'react'
import { MemoryRouter } from 'react-router-dom'
import { FindspotService } from 'fragmentarium/application/FindspotService'
import type { FindspotMapLocation } from 'fragmentarium/domain/findspotMapLocation'
import type { Fragment } from 'fragmentarium/domain/fragment'
import Details from 'fragmentarium/ui/info/Details'
import { createDetailsTestContext } from 'fragmentarium/ui/info/Details.testSupport'

export const location: FindspotMapLocation = {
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

export function setup() {
  const { fragmentService, dossiersService } = createDetailsTestContext()
  fragmentService.fetchGenres.mockResolvedValue([])
  fragmentService.fetchPeriods.mockResolvedValue([])
  const fetchMapLocation = jest.fn().mockResolvedValue(location)
  const findspotService = new FindspotService({
    fetchMapLocation,
    fetchFindspots: jest.fn(),
    fetchMapData: jest.fn(),
  })

  const view = (fragment: Fragment): JSX.Element => (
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
