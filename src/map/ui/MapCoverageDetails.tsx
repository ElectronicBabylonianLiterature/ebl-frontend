import React from 'react'
import { mapSites } from 'fragmentarium/domain/mapSites'
import type { FindspotMapData } from 'fragmentarium/domain/findspotMapData'
import { countLabel } from 'map/domain/mapResearchLabels'
import type {
  FragmentMapDataState,
  SiteFragmentMapDataState,
} from 'map/domain/useFragmentMapData'

function countAccessibleRecords(findspots: readonly FindspotMapData[]): number {
  return findspots.reduce(
    (sum, findspot) => sum + findspot.accessibleFragmentCount,
    0,
  )
}

export function coverageResultMessage(data: FragmentMapDataState): string {
  const sites = [...data.sites.values()]
  if (sites.some(({ status }) => status === 'loading'))
    return 'Loading matching records…'
  const loaded = sites.filter(
    ({ status }) =>
      status === 'loaded-with-mappings' || status === 'loaded-empty',
  ).length
  if (loaded === 0) return 'Matching record counts are unavailable.'
  const records = countAccessibleRecords(data.findspots)
  return `${countLabel(records, 'accessible record')} across ${loaded} of ${mapSites().length} sites.`
}

function SiteCounts({
  state,
}: {
  readonly state?: SiteFragmentMapDataState
}): JSX.Element {
  if (
    state?.status === 'loaded-with-mappings' ||
    state?.status === 'loaded-empty'
  ) {
    const records = countAccessibleRecords(state.findspots)
    return (
      <>
        <td>{records.toLocaleString()}</td>
        <td>{state.findspots.length.toLocaleString()}</td>
        <td>{state.polygonSummaries.size.toLocaleString()}</td>
      </>
    )
  }

  return (
    <td colSpan={3}>
      {state?.status === 'loading' ? 'Loading…' : 'Unavailable'}
    </td>
  )
}

export default function MapCoverageDetails({
  data,
}: {
  readonly data: FragmentMapDataState
}): JSX.Element {
  return (
    <details className="map-data-disclosure">
      <summary>Site coverage</summary>
      <table className="map-coverage-sites" aria-label="Coverage by site">
        <thead>
          <tr>
            <th scope="col">Site</th>
            <th scope="col">Records</th>
            <th scope="col">Findspots</th>
            <th scope="col">Areas</th>
          </tr>
        </thead>
        <tbody>
          {mapSites().map(({ siteId, siteName }) => (
            <tr key={siteId}>
              <th scope="row">{siteName}</th>
              <SiteCounts state={data.sites.get(siteId)} />
            </tr>
          ))}
        </tbody>
      </table>
      <details className="map-data-disclosure">
        <summary>How to read coverage</summary>
        <p>
          Records are accessible catalogued records that match the filters.
          Findspots and areas describe the mapped coverage.
        </p>
        <p>
          The service returns mapped findspots. Totals for unmapped or
          unresolved findspots and excluded source-site conflicts are
          unavailable.
        </p>
        <p>
          Polygons represent associated excavation areas. Site markers are
          geographic reference points. Gaps can reflect missing links or
          uncertain locations. Sparse coverage gives no measure of ancient
          textual activity.
        </p>
      </details>
    </details>
  )
}
