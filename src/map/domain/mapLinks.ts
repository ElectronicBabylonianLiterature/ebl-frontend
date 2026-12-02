import { stringify } from 'common/utils/queryString'
import type { MapResearchFilters } from 'fragmentarium/domain/mapResearchFilters'

export function buildFragmentSearchLink(
  provenanceName: string,
  filters?: MapResearchFilters,
): string {
  return `/library/search?${stringify({ site: provenanceName, ...filters })}`
}

export function buildFindspotFragmentSearchLink(
  findspotId: number,
  filters?: MapResearchFilters,
): string {
  return `/library/search?${stringify({ findspotId, ...filters })}`
}
