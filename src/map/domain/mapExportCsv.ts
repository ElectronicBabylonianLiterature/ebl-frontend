import type { MapExportContext, MapExportRow } from 'map/domain/mapExportData'
import { exportPolygonProvenance } from 'map/domain/mapArtifactProvenance'

export const CSV_COLUMNS = [
  'siteId',
  'polygonId',
  'label',
  'dataStatus',
  'mappedFindspotIds',
  'mappedFindspotCount',
  'accessibleFragmentCount',
  'areaSquareKm',
  'locationPrecision',
  'matchMethod',
  'scopeType',
  'scopeBounds',
  'scopePolygonId',
  'visualization',
  'siteFilter',
  'exportedAt',
  'shareUrl',
  'canonicalSiteId',
  'artifactSourceRevision',
  'mappingSourceRevisions',
  'artifactManifestSha256',
  'polygonGeometrySha256',
  'artifactContractRevision',
] as const

const RESEARCH_FILTER_COLUMNS = [
  'scriptPeriod',
  'scriptPeriodModifier',
  'genre',
] as const

function startsWithFormula(value: string): boolean {
  for (const character of value) {
    const codePoint = character.charCodeAt(0)
    if (
      /\s/.test(character) ||
      codePoint <= 0x1f ||
      (codePoint >= 0x7f && codePoint <= 0x9f)
    ) {
      continue
    }
    return '=+-@'.includes(character)
  }
  return false
}

function escapeCsvValue(value: string): string {
  const guarded = startsWithFormula(value) ? `'${value}` : value
  return /[",\r\n]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded
}

function optional(value: number | string | null): string {
  return value === null ? '' : String(value)
}

function csvCells(row: MapExportRow, context: MapExportContext): string[] {
  const provenance = exportPolygonProvenance(row.siteId)
  const scopeBounds =
    context.scope.type === 'viewport'
      ? JSON.stringify(context.scope.bounds)
      : ''
  const scopePolygonId =
    context.scope.type === 'selection'
      ? 'polygonId' in context.scope
        ? context.scope.polygonId
        : row.polygonId
      : ''
  return [
    row.siteId,
    row.polygonId,
    row.label,
    row.dataStatus,
    row.mappedFindspotIds?.join(' ') ?? '',
    optional(row.mappedFindspotCount),
    optional(row.accessibleFragmentCount),
    row.areaSquareKm === null ? '' : row.areaSquareKm.toFixed(6),
    row.locationPrecision ?? '',
    row.matchMethod ?? '',
    context.scope.type,
    scopeBounds,
    scopePolygonId,
    context.visualization,
    context.siteFilter,
    context.exportedAt,
    context.shareUrl,
    provenance.canonicalSiteId ?? '',
    provenance.artifactSourceRevision ?? '',
    provenance.mappingSourceRevisions.join('|'),
    provenance.artifactManifestSha256 ?? '',
    provenance.polygonGeometrySha256 ?? '',
    provenance.artifactContractRevision ?? '',
    ...RESEARCH_FILTER_COLUMNS.flatMap((key) =>
      context.researchFilters ? [context.researchFilters[key] ?? ''] : [],
    ),
  ]
}

export function buildExportCsv(
  rows: readonly MapExportRow[],
  context: MapExportContext,
): string {
  return [
    [
      ...CSV_COLUMNS,
      ...(context.researchFilters ? RESEARCH_FILTER_COLUMNS : []),
    ].join(','),
    ...rows.map((row) => csvCells(row, context).map(escapeCsvValue).join(',')),
  ].join('\r\n')
}
