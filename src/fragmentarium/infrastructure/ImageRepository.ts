import Folio from 'fragmentarium/domain/Folio'
import type { ImageRepository } from 'fragmentarium/application/FragmentService'

class ApiImageRepository implements ImageRepository {
  private readonly apiClient

  constructor(apiClient: {
    fetchBlob: (
      url: string,
      authorize: boolean,
      signal?: AbortSignal,
    ) => Promise<Blob>
  }) {
    this.apiClient = apiClient
  }

  find(fileName: string): Promise<Blob> {
    return this.apiClient.fetchBlob(
      `/images/${encodeURIComponent(fileName)}`,
      false,
    )
  }

  findFolio(folio: Folio, signal?: AbortSignal): Promise<Blob> {
    const name = encodeURIComponent(folio.name)
    const number = encodeURIComponent(folio.number)
    return this.apiClient.fetchBlob(`/folios/${name}/${number}`, false, signal)
  }

  findPhoto(number: string, signal?: AbortSignal): Promise<Blob> {
    return this.apiClient.fetchBlob(
      `/fragments/${encodeURIComponent(number)}/photo`,
      false,
      signal,
    )
  }
}

export default ApiImageRepository
