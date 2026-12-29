import { produce } from 'immer'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'
import Annotation from 'fragmentarium/domain/annotation'

export default function initializeAnnotations(
  initialAnnotations: readonly Annotation[],
  tokens: ReadonlyArray<ReadonlyArray<AnnotationToken>>,
): readonly Annotation[] {
  const readings = new Set(
    tokens.flat().map(({ path, value }) => JSON.stringify([path, value])),
  )
  return initialAnnotations.map((annotation) => {
    return readings.has(
      JSON.stringify([annotation.data.path, annotation.data.value]),
    )
      ? annotation
      : produce(annotation, (draft) => {
          ;(draft as Annotation & { outdated: boolean }).outdated = true
        })
  })
}
