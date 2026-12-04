import React from 'react'
import { act, render, waitFor } from '@testing-library/react'
import { FindspotService } from 'fragmentarium/application/FindspotService'
import { location } from 'fragmentarium/ui/info/Details.findspotMap.testSupport'
import TabletFindspotMap from 'fragmentarium/ui/info/TabletFindspotMap'

const mockResolveGeometryImport = jest.fn()

jest.mock('map/domain/excavationPolygonIndex', () => ({
  __esModule: true,
  then: (resolve: (geometry: unknown) => void): void => {
    mockResolveGeometryImport(resolve)
  },
}))

it('does not request geometry when the preview leaves before its module loads', async () => {
  const loadExcavationPolygonIndex = jest.fn()
  const service = new FindspotService({
    fetchMapLocation: jest.fn().mockResolvedValue(location),
    fetchFindspots: jest.fn(),
    fetchMapData: jest.fn(),
  })

  const { unmount } = render(
    <TabletFindspotMap
      findspotId={location.findspotId}
      findspotService={service}
    />,
  )
  await waitFor(() =>
    expect(mockResolveGeometryImport).toHaveBeenCalledTimes(1),
  )
  unmount()

  await act(async () => {
    mockResolveGeometryImport.mock.calls[0][0]({ loadExcavationPolygonIndex })
  })

  expect(loadExcavationPolygonIndex).not.toHaveBeenCalled()
})
