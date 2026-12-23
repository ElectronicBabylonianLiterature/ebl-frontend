import BibliographyEntry from 'bibliography/domain/BibliographyEntry'
import ApiClient from 'http/ApiClient'
import { stringify } from 'common/utils/queryString'

type EntryData = Record<string, unknown>

function createEntry(cslData: EntryData): BibliographyEntry {
  return new BibliographyEntry(cslData)
}

export default class BibliographyRepository {
  private readonly apiClient: ApiClient

  constructor(apiClient: ApiClient) {
    this.apiClient = apiClient
  }

  find(id: string, lookup?: 'interactive'): Promise<BibliographyEntry> {
    const path = `/bibliography/${encodeURIComponent(id)}`
    const request =
      lookup === 'interactive'
        ? this.apiClient.fetchJson<EntryData>(path, false, undefined, {
            expectedStatus: 404,
          })
        : this.apiClient.fetchJson<EntryData>(path, false)
    return request.then(createEntry)
  }

  findMany(ids: readonly string[]): Promise<readonly BibliographyEntry[]> {
    return this.apiClient
      .fetchJson<
        Record<string, unknown>[]
      >(`/bibliography/list?${stringify({ ids }, { arrayFormat: 'comma' })}`, false)
      .then((result) => result.map(createEntry))
  }

  search(query: string, signal?: AbortSignal): Promise<BibliographyEntry[]> {
    return this.apiClient
      .fetchJson<
        Record<string, unknown>[]
      >(`/bibliography?query=${encodeURIComponent(query)}`, false, signal)
      .then((result) => result.map(createEntry))
  }

  update(entry: BibliographyEntry): Promise<BibliographyEntry> {
    return this.apiClient
      .postJson<Record<
        string,
        unknown
      > | null>(`/bibliography/${encodeURIComponent(entry.id)}`, entry.toCslData())
      .then((response) => (response === null ? entry : createEntry(response)))
  }

  create(entry: BibliographyEntry): Promise<BibliographyEntry> {
    return this.apiClient
      .postJson<Record<string, unknown>>(`/bibliography`, entry.toCslData())
      .then(createEntry)
  }
  listAllBibliography(): Promise<string[]> {
    return this.apiClient.fetchJson<string[]>(`/bibliography/all`, false)
  }
}
