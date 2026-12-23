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

function inBounds(start: number, length: number): boolean {
  if (!Number.isFinite(start) || !Number.isFinite(length)) return false
  return start >= 0 && length > 0 && start + length <= 100 + 1e-9
}

function validPath({ path, type }: AnnotationData): boolean {
  if (!Array.isArray(path) || path.length > 16) return false
  if (type === AnnotationTokenType.HasSign && path.length === 0) return false
  return path.every((index) => Number.isSafeInteger(index) && index >= 0)
}

function validRows(rows: AnnotationSetDto['annotations']): boolean {
  if (!Array.isArray(rows)) return false
  const ids = new Set<string>()
  return rows.every((row) => {
    if (!row?.geometry || !row.data) return false
    const { x, y, width, height } = row.geometry
    if (!inBounds(x, width) || !inBounds(y, height)) return false
    const { id, signName, value, type } = row.data
    if (typeof id !== 'string' || !id.trim() || ids.has(id)) return false
    ids.add(id)
    return (
      typeof signName === 'string' &&
      typeof value === 'string' &&
      Object.values(AnnotationTokenType).includes(type) &&
      validPath(row.data)
    )
  })
}

function matchesBinding(
  dto: AnnotationSetDto,
  expected: AnnotationBinding,
): boolean {
  return (
    dto.fragmentNumber === expected.fragmentNumber &&
    dto.mediaId === expected.mediaId &&
    dto.revision === expected.revision
  )
}

function validRevisions(
  dto: AnnotationSetDto,
  expected: AnnotationBinding,
  nextRevision?: number,
): boolean {
  if (
    typeof dto.textRevision !== 'string' ||
    !/^[a-f0-9]{64}$/.test(dto.textRevision)
  )
    return false
  if ('textRevision' in expected && dto.textRevision !== expected.textRevision)
    return false
  return (
    Number.isSafeInteger(dto.annotationRevision) &&
    dto.annotationRevision >= 0 &&
    (nextRevision === undefined || nextRevision === dto.annotationRevision)
  )
}

export function readAnnotationSet(
  dto: AnnotationSetDto,
  expected: AnnotationBinding,
  nextRevision?: number,
): AnnotationSet {
  if (
    !dto ||
    !matchesBinding(dto, expected) ||
    !validRevisions(dto, expected, nextRevision) ||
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
