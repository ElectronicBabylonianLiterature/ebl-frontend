import { accessDenied } from 'http/mediaErrors'
import SignService from 'signs/application/SignService'
import { SignImagePage } from 'signs/domain/CroppedAnnotation'
import ConcurrencyLimiter from 'common/utils/ConcurrencyLimiter'

export default async function loadClusterAnnotations({
  clusterIds,
  signService,
  signName,
  scriptAbbr,
  signal,
  limiter = new ConcurrencyLimiter(4),
}: {
  clusterIds: string[]
  signService: SignService
  signName: string
  scriptAbbr: string
  signal?: AbortSignal
  limiter?: ConcurrencyLimiter
}): Promise<Map<string, SignImagePage>> {
  const results = await Promise.all(
    clusterIds.map((id) =>
      limiter
        .run(
          () =>
            signService.getClusterVariants(signName, id, scriptAbbr, signal),
          signal,
        )
        .catch((error: unknown) => {
          if (!signal?.aborted && accessDenied(error)) throw error
          return undefined
        }),
    ),
  )
  const pages = new Map<string, SignImagePage>()
  if (signal?.aborted) return pages
  results.forEach((result, index) => {
    if (result && (result.items.length || result.more)) {
      pages.set(clusterIds[index], result)
    }
  })
  return pages
}
