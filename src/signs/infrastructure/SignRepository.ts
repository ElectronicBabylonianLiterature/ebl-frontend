import ApiClient, { isNotFoundError } from 'http/ApiClient'
import Sign, {
  MesZlKap2Entry,
  OrderedSign,
  SignDto,
  SignQuery,
  UnicodeAtf,
} from 'signs/domain/Sign'
import { stringify } from 'common/utils/queryString'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import { associateSigns, SignResults } from 'signs/application/associateSigns'
import { CroppedAnnotation } from 'signs/domain/CroppedAnnotation'
import _ from 'lodash'
import { MesopotamianDate } from 'chronology/domain/Date'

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
    return this.apiClient
      .fetchJson<
        CroppedAnnotation[]
      >(`/signs/${encodeURIComponent(signName)}/images?centroids_only=true&include_unclustered=true`, false, signal)
      .then(this.processCroppedAnnotations)
  }

  getClusterVariants(
    signName: string,
    clusterId: string,
    script: string,
  ): Promise<CroppedAnnotation[]> {
    return this.apiClient
      .fetchJson<
        CroppedAnnotation[]
      >(`/signs/${encodeURIComponent(signName)}/images/cluster/${encodeURIComponent(clusterId)}?script=${encodeURIComponent(script)}`, false)
      .then(this.processCroppedAnnotations)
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
