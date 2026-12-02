import React from 'react'
import { mapSites } from 'fragmentarium/domain/mapSites'
import type {
  FragmentMapDataState,
  SiteFragmentMapDataState,
} from 'map/domain/useFragmentMapData'

function describeSite(state?: SiteFragmentMapDataState): string {
  switch (state?.status) {
    case 'loaded-with-mappings': {
      const count = state.findspots.reduce(
        (total, findspot) => total + findspot.accessibleFragmentCount,
        0,
      )
      return `${state.findspots.length} mapped findspots across ${state.polygonSummaries.size} areas · ${count} matching accessible records`
    }
    case 'loaded-empty':
      return 'No mapped findspots returned'
    case 'loading':
      return 'Loading linked data…'
    case 'incompatible':
      return 'Linked data is incompatible with the current geometry'
    case 'error':
      return 'Linked data unavailable'
    default:
      return 'Linked data not configured'
  }
}

export default function MapCoverageDetails({
  data,
}: {
  readonly data: FragmentMapDataState
}): JSX.Element {
  return (
    <details className="map-data-disclosure">
      <summary>About coverage and uncertainty</summary>
      <ul className="map-coverage-sites">
        {mapSites().map(({ siteId, siteName }) => (
          <li key={siteId}>
            <strong>{siteName}</strong>
            <span>{describeSite(data.sites.get(siteId))}</span>
          </li>
        ))}
      </ul>
      <p>
        Counts describe accessible catalogued records linked to mapped
        findspots. A loaded zero means no accessible records match the filters.
        Loading or unavailable data has no count.
      </p>
      <p>
        Coverage varies by site. The service returns mapped findspots only.
        Totals for unmapped or unresolved findspots and excluded source-site
        conflicts are unavailable.
      </p>
      <p>
        Polygons represent associated excavation areas. Site markers are
        geographic reference points. Gaps can reflect missing links or uncertain
        locations. Sparse coverage gives no measure of ancient textual activity.
      </p>
    </details>
  )
}
