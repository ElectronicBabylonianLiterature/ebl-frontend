import type { CSSProperties } from 'react'
import type { MediaTileSet } from 'fragmentarium/domain/media'

export interface Tile {
  x: number
  y: number
  divisor: number
  style: CSSProperties
}

type Bounds = Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>

export function visibleTiles(
  tiles: MediaTileSet,
  previewWidth: number,
  image: Bounds,
  viewport: Bounds,
  {
    density,
    onLimit,
  }: { density: number; onLimit?: (limited: boolean) => void },
): Tile[] {
  const { width, height, tileSize, maxDivisor } = tiles
  if (!image.width || !image.height || image.width * density <= previewWidth) {
    onLimit?.(false)
    return []
  }
  let divisor = 1
  while (divisor < maxDivisor && image.width * density * divisor * 2 <= width)
    divisor *= 2
  const columns =
    Math.ceil((viewport.width * width) / (image.width * tileSize * divisor)) + 1
  const rows =
    Math.ceil(
      (viewport.height * height) / (image.height * tileSize * divisor),
    ) + 1
  onLimit?.(columns * rows > 96)
  if (columns * rows > 96) return []
  const step = tileSize * divisor
  const left = ((viewport.left - image.left) / image.width) * width
  const top = ((viewport.top - image.top) / image.height) * height
  const right = Math.min(width, left + (viewport.width / image.width) * width)
  const bottom = Math.min(
    height,
    top + (viewport.height / image.height) * height,
  )
  const result: Tile[] = []
  for (let y = Math.max(0, Math.floor(top / step)); y * step < bottom; y++) {
    for (let x = Math.max(0, Math.floor(left / step)); x * step < right; x++) {
      result.push({
        x,
        y,
        divisor,
        style: {
          left: x * step,
          top: y * step,
          width: Math.min(step, width - x * step),
          height: Math.min(step, height - y * step),
        },
      })
    }
  }
  return result
}
