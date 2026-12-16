import type {
  MappingEvidence,
  PolygonResearchSummary,
  SummaryLocationPrecision,
} from 'map/domain/mapResearchSummary'
import type { FragmentMapDataStatus } from 'map/domain/useFragmentMapData'

export function linkedDataMessage(
  status: FragmentMapDataStatus,
  research: PolygonResearchSummary,
): string {
  if (status === 'loaded-with-mappings' || status === 'loaded-empty') {
    const records = countLabel(
      research.accessibleFragmentCount,
      'accessible tablet',
    )
    const findspots = countLabel(research.mappedFindspotCount, 'findspot')
    return `${records} across ${findspots}.`
  }

  return {
    'not-configured': 'Linked tablet data is not configured for this site.',
    loading: 'Loading linked tablet data…',
    error: 'Linked tablet data is unavailable right now.',
    incompatible: 'Linked tablet data is incompatible with this map.',
  }[status]
}
const EVIDENCE_LABELS: Readonly<Record<MappingEvidence, string>> = {
  'verified-source': 'Verified-source mapping',
  curated: 'Curated mapping',
  mixed: 'Mixed mapping evidence',
  unmapped: 'No mapped findspot',
}

const EVIDENCE_SHORT_LABELS: Readonly<Record<MappingEvidence, string>> = {
  'verified-source': 'Verified source',
  curated: 'Curated',
  mixed: 'Mixed evidence',
  unmapped: 'Unmapped',
}

export function mappingEvidenceShortLabel(evidence: MappingEvidence): string {
  return EVIDENCE_SHORT_LABELS[evidence]
}

const PRECISION_LABELS: Readonly<Record<SummaryLocationPrecision, string>> = {
  'excavation-area': 'Excavation area',
  mixed: 'Mixed precision',
  unknown: 'Precision unknown',
}

export function mappingEvidenceLabel(evidence: MappingEvidence): string {
  return EVIDENCE_LABELS[evidence]
}

export function locationPrecisionLabel(
  precision: SummaryLocationPrecision,
): string {
  return PRECISION_LABELS[precision]
}

export const FRAGMENT_ACCESS_NOTE =
  'Tablet counts reflect records accessible to the current user.'

export const EXCAVATION_AREA_NOTE =
  'Excavation polygons represent mapped archaeological areas, not exact tablet coordinates.'

export function pluralize(
  count: number,
  singular: string,
  plural = `${singular}s`,
): string {
  return count === 1 ? singular : plural
}

export function countLabel(
  count: number,
  singular: string,
  plural?: string,
): string {
  return `${count.toLocaleString('en')} ${pluralize(count, singular, plural)}`
}

const SQUARE_METRES_PER_SQUARE_KM = 1_000_000

export function mappedAreaLabel(areaSquareKm: number): string {
  if (areaSquareKm < 1) {
    const squareMetres = Math.max(
      1,
      Math.round(areaSquareKm * SQUARE_METRES_PER_SQUARE_KM),
    )
    return `${squareMetres.toLocaleString('en')} m²`
  }
  return `${areaSquareKm.toLocaleString('en', { maximumFractionDigits: 2 })} km²`
}
