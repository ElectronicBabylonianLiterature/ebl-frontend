import ApiClient, { isNotFoundError } from 'http/ApiClient'
import Sign, {
  MesZlKap2Entry,
  OrderedSign,
  SignDto,
  SignQuery,
  UnicodeAtf,
} from 'signs/domain/Sign'
import { createAbortError } from 'common/utils/abortError'
import { Periods } from 'common/utils/periodDefinitions'
import { stringify } from 'common/utils/queryString'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import { associateSigns, SignResults } from 'signs/application/associateSigns'
import { CroppedAnnotation } from 'signs/domain/CroppedAnnotation'
import _ from 'lodash'
import { MesopotamianDate } from 'chronology/domain/Date'

interface SignImagePage {
  items: CroppedAnnotation[]
  nextOffset: number | null
}

class SignRepository {
  private readonly apiClient: ApiClient

  constructor(apiClient: ApiClient) {
    this.apiClient = apiClient
  }

  private processCroppedAnnotations = (
    croppedAnnotations: CroppedAnnotation[],
  ): CroppedAnnotation[] => {
    return croppedAnnotations.map((croppedAnnotation) => {
      if (!_.isEmpty(croppedAnnotation.date)) {
        croppedAnnotation.date = MesopotamianDate.fromJson(
          croppedAnnotation.date,
        )
      } else {
        croppedAnnotation.date = undefined
      }
      return croppedAnnotation
    })
  }

  associateSigns(
    tokens: ReadonlyArray<ReadonlyArray<AnnotationToken>>,
    signal?: AbortSignal,
    results?: SignResults,
  ): Promise<ReadonlyArray<ReadonlyArray<AnnotationToken>>> {
    return associateSigns(
      tokens,
      (query, signal) => this.search(query, signal),
      signal,
      results,
    )
  }

  getCentroidImages(
    signName: string,
    signal?: AbortSignal,
  ): Promise<CroppedAnnotation[]> {
    return this.fetchImagePages(
      `/signs/${encodeURIComponent(signName)}/images?centroids_only=true&include_unclustered=true`,
      signal,
    )
  }

  getClusterVariants(
    signName: string,
    clusterId: string,
    script: string,
    signal?: AbortSignal,
  ): Promise<CroppedAnnotation[]> {
    return this.fetchImagePages(
      `/signs/${encodeURIComponent(signName)}/images/cluster/${encodeURIComponent(clusterId)}?script=${encodeURIComponent(script || Periods.None.name)}`,
      signal,
    )
  }

  private async fetchImagePages(
    path: string,
    signal?: AbortSignal,
  ): Promise<CroppedAnnotation[]> {
    if (signal?.aborted) {
      throw createAbortError(signal)
    }
    const annotations: CroppedAnnotation[] = []
    let offset: number | null = 0
    while (offset !== null) {
      const page: SignImagePage | CroppedAnnotation[] =
        await this.apiClient.fetchJson(
          `${path}&offset=${offset}`,
          false,
          signal,
        )
      if (signal?.aborted) {
        throw createAbortError(signal)
      }
      if (Array.isArray(page)) {
        return this.processCroppedAnnotations(page)
      }
      const { items, nextOffset } = page
      if (
        !Array.isArray(items) ||
        (nextOffset !== null &&
          (!Number.isSafeInteger(nextOffset) ||
            nextOffset <= offset ||
            nextOffset > 0x7fffffff))
      ) {
        throw new Error('Invalid sign image page.')
      }
      annotations.push(...items)
      offset = nextOffset
    }
    return this.processCroppedAnnotations(annotations)
  }

  search(signQuery: SignQuery, signal?: AbortSignal): Promise<Sign[]> {
    return this.apiClient
      .fetchJson<SignDto[]>(`/signs?${stringify(signQuery)}`, false, signal)
      .then((signDtos) => signDtos.map((signDto) => Sign.fromDto(signDto)))
  }

  find(signName: string, signal?: AbortSignal): Promise<Sign> {
    return this.apiClient
      .fetchJson<SignDto>(
        `/signs/${encodeURIComponent(signName)}`,
        false,
        signal,
      )
      .then(Sign.fromDto)
  }

  findMesZlKap2(
    signName: string,
    signal?: AbortSignal,
  ): Promise<MesZlKap2Entry[]> {
    return this.findMesZlEntries(signName, 'meszl-kap2', signal)
  }

  findMesZlAnhang2(
    signName: string,
    signal?: AbortSignal,
  ): Promise<MesZlKap2Entry[]> {
    return this.findMesZlEntries(signName, 'meszl-anhang2', signal)
  }

  private findMesZlEntries(
    signName: string,
    resource: string,
    signal?: AbortSignal,
  ): Promise<MesZlKap2Entry[]> {
    return this.apiClient
      .fetchJson<
        MesZlKap2Entry[]
      >(`/signs/${encodeURIComponent(signName)}/${resource}`, true, signal)
      .catch((error) => {
        if (isNotFoundError(error)) {
          return []
        }
        throw error
      })
  }

  listAllSigns(): Promise<string[]> {
    return this.apiClient.fetchJson(`/signs/all`, false)
  }

  findSignsByOrder(
    signName: string,
    sortEra: string,
    signal?: AbortSignal,
  ): Promise<OrderedSign[][]> {
    return this.apiClient.fetchJson(
      `/signs/${encodeURIComponent(signName)}/${sortEra}`,
      false,
      signal,
    )
  }

  getUnicodeFromAtf(text: string, signal?: AbortSignal): Promise<UnicodeAtf[]> {
    return this.apiClient.fetchJson(
      `/signs/transliteration/${encodeURIComponent(text)}`,
      false,
      signal,
    )
  }
}

export default SignRepository
