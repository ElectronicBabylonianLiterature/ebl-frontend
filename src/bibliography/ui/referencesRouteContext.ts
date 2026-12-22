import type BibliographyService from 'bibliography/application/BibliographyService'
import type BibliographyEntry from 'bibliography/domain/BibliographyEntry'

const TOOLS_REFERENCES_ROOT = '/tools/references'

export function getReferencesRouteRoot(): string {
  return TOOLS_REFERENCES_ROOT
}

export function referencesNewRoute(): string {
  return `${getReferencesRouteRoot()}/new-reference`
}

export async function loadReferenceEntry({
  bibliographyService,
  match,
}: {
  bibliographyService: Pick<BibliographyService, 'find'>
  match: { params: Record<string, string | undefined> }
}): Promise<BibliographyEntry> {
  let id: string
  try {
    id = decodeURIComponent(match.params.id ?? '')
  } catch {
    throw new Error('Invalid bibliography reference URL.')
  }
  return bibliographyService.find(id, 'interactive')
}

export function referencesEntryRoute(entryId: string): string {
  return `${getReferencesRouteRoot()}/${encodeURIComponent(entryId)}`
}

export function referencesEditRoute(entryId: string): string {
  return `${referencesEntryRoute(entryId)}/edit`
}
