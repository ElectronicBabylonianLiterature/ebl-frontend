export interface LadEntry {
  readonly id: string
  readonly lemma: string
  readonly url: string
  readonly status?: string
  readonly edition?: string | number
  readonly header?: {
    readonly pos?: { readonly term: string } | null
    readonly meaning?: Readonly<Record<string, string>> | null
  }
}

export const ladApiUrl = 'https://lad.saw-leipzig.de/api/v1/entries'

export default class LadRepository {
  async find(ladId: string, signal?: AbortSignal): Promise<LadEntry> {
    const response = await fetch(`${ladApiUrl}/${encodeURIComponent(ladId)}`, {
      signal,
    })
    if (!response.ok) {
      throw new Error(`LAD responded with ${response.status}.`)
    }
    return response.json()
  }
}
