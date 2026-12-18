import Annotation, { Geometry } from 'fragmentarium/domain/annotation'
import _ from 'lodash'
import { AnnotationToken } from 'fragmentarium/domain/annotation-token'

interface Point {
  x: number
  y: number
}

function getCenterPoint(geometry: Geometry): Point {
  return {
    x: geometry.x + geometry.width / 2,
    y: geometry.y + geometry.height / 2,
  }
}

function getNeighbouringAnnotations(
  point: Point,
  annotations: readonly Annotation[],
): Annotation[] {
  return annotations.filter((annotation) => {
    const isHeightInRange =
      annotation.geometry.y < point.y &&
      point.y < annotation.geometry.y + annotation.geometry.height
    const isNeighbouring = point.x < annotation.geometry.x
    return isHeightInRange && isNeighbouring
  })
}

export default function automaticAlignment(
  tokens: readonly (readonly AnnotationToken[])[],
  annotation: Annotation,
  annotations: readonly Annotation[],
): readonly Annotation[] {
  const enabledTokens = tokens.map((tokensRow) =>
    tokensRow.filter((tokenSecond) => tokenSecond.enabled),
  )

  const neighbouringTokens: AnnotationToken[] = []

  for (const row of enabledTokens) {
    let isAnnotationFound = false
    for (const columnElement of row) {
      if (isAnnotationFound) {
        neighbouringTokens.push(columnElement)
      } else if (_.isEqual(annotation.data.path, columnElement.path)) {
        isAnnotationFound = true
      }
    }
    if (isAnnotationFound) {
      break
    }
  }
  const neighbouringAnnotations = getNeighbouringAnnotations(
    getCenterPoint(annotation.geometry),
    annotations,
  )

  neighbouringAnnotations.sort(
    (a, b) =>
      a.geometry.x - b.geometry.x ||
      a.geometry.y - b.geometry.y ||
      (a.data.id ?? '').localeCompare(b.data.id ?? ''),
  )
  const assignments = new Map(
    neighbouringAnnotations
      .slice(0, neighbouringTokens.length)
      .map((box, index) => [box, neighbouringTokens[index]] as const),
  )
  // A partial shift can change the reading of every subsequent box. Keep
  // just the manual edit if a reading is occupied outside this replacement.
  const occupied = new Set(
    annotations
      .filter((box) => !assignments.has(box) && box.data.path.length)
      .map((box) => box.data.path.join(',')),
  )
  for (const token of assignments.values()) {
    if (occupied.has(token.path.join(','))) return annotations
  }
  return annotations.map((box) => {
    const token = assignments.get(box)
    return token
      ? new Annotation(box.geometry, {
          id: box.data.id,
          value: token.value,
          type: token.type,
          path: token.path,
          signName: token.sign?.name || '',
        })
      : box
  })
}
