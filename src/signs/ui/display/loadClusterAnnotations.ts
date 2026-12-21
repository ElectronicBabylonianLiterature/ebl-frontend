import { accessDenied } from 'signs/ui/display/signImageAccess'
import SignService from 'signs/application/SignService'
import { SignImagePage } from 'signs/domain/CroppedAnnotation'
import ConcurrencyLimiter from 'common/utils/ConcurrencyLimiter'

export default async function loadClusterAnnotations({
  clusterIds,
  signService,
  signName,
  scriptAbbr,
  signal,
}: {
  clusterIds: string[]
  signService: SignService
  signName: string
  scriptAbbr: string
  signal?: AbortSignal
}): Promise<Map<string, SignImagePage>> {
  const limiter = new ConcurrencyLimiter(4)
  const results = await Promise.allSettled(
    clusterIds.map((id) =>
      limiter.run(
        () => signService.getClusterVariants(signName, id, scriptAbbr, signal),
        signal,
      ),
    ),
  )
  for (const result of results) {
    if (result.status === 'rejected' && accessDenied(result.reason))
      throw result.reason
  }
  const pages = new Map<string, SignImagePage>()
  results.forEach((result, index) => {
    if (
      result.status === 'fulfilled' &&
      (result.value.items.length || result.value.more)
    ) {
      pages.set(clusterIds[index], result.value)
    }
  })
  return pages
}
