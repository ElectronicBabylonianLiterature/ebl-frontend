import Annotation, {
  AnnotationBinding,
  AnnotationSet,
  AnnotationData,
  AnnotationTokenType,
  Geometry,
} from 'fragmentarium/domain/annotation'
import { ApiError } from 'http/ApiClient'

export interface AnnotationSetDto extends AnnotationBinding {
  textRevision: string
  annotationRevision: number
  annotations: readonly {
    geometry: Omit<Geometry, 'type'>
    data: AnnotationData
  }[]
}

function validRows(rows: AnnotationSetDto['annotations']): boolean {
  const ids = new Set<string>()
  return rows.every((row) => {
    if (!row?.geometry || !row.data) return false
    const { x, y, width, height } = row.geometry
    const { id, path, signName, value, type } = row.data
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) return false
    ids.add(id)
    return (
      [x, y, width, height].every(Number.isFinite) &&
      x >= 0 &&
      y >= 0 &&
      width > 0 &&
      height > 0 &&
      // Match the server tolerance when percentages round at the far edge.
      x + width <= 100 + 1e-9 &&
      y + height <= 100 + 1e-9 &&
      typeof signName === 'string' &&
      typeof value === 'string' &&
      Object.values(AnnotationTokenType).includes(type) &&
      Array.isArray(path) &&
      path.length <= 16 &&
      path.every((index) => Number.isSafeInteger(index) && index >= 0) &&
      (type !== AnnotationTokenType.HasSign || path.length > 0)
    )
  })
}

export function readAnnotationSet(
  dto: AnnotationSetDto,
  expected: AnnotationBinding,
  nextRevision?: number,
): AnnotationSet {
  if (
    !dto ||
    dto.fragmentNumber !== expected.fragmentNumber ||
    dto.mediaId !== expected.mediaId ||
    dto.revision !== expected.revision ||
    typeof dto.textRevision !== 'string' ||
    !/^[a-f0-9]{64}$/.test(dto.textRevision) ||
    ('textRevision' in expected &&
      dto.textRevision !== expected.textRevision) ||
    !Number.isSafeInteger(dto.annotationRevision) ||
    dto.annotationRevision < 0 ||
    (nextRevision !== undefined && nextRevision !== dto.annotationRevision) ||
    !Array.isArray(dto.annotations) ||
    !validRows(dto.annotations)
  ) {
    throw new ApiError(
      'The annotation response does not match this photograph or version. Reload to review the current set.',
      {},
      409,
    )
  }
  return {
    ...dto,
    annotations: dto.annotations.map(
      ({ geometry, data }) =>
        new Annotation({ ...geometry, type: 'RECTANGLE' }, data),
    ),
  }
}
