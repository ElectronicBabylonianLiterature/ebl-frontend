import Annotation, { Geometry } from 'fragmentarium/domain/annotation'

export interface CropFrame {
  width: number
  height: number
  tileSize?: number
}

// Match annotation_pixels.regions and Python's half-to-even edge rounding.
function edge(percent: number, pixels: number): number {
  const value = (percent / 100) * pixels
  const lower = Math.floor(value)
  return value - lower === 0.5 && lower % 2 === 0 ? lower : Math.round(value)
}

function unchanged(a: Geometry, b?: Geometry): boolean {
  return (
    a.x === b?.x && a.y === b.y && a.width === b.width && a.height === b.height
  )
}

function pixelBounds(geometry: Geometry, { width, height }: CropFrame) {
  const { x, y, width: w, height: h } = geometry
  const left = edge(x, width)
  const top = edge(y, height)
  const right = edge(x + w, width)
  const bottom = edge(y + h, height)

  return { left, top, right, bottom }
}

function includeTiles(
  tiles: Set<string>,
  { left, top, right, bottom }: ReturnType<typeof pixelBounds>,
  tileSize: number,
): void {
  for (let row = Math.floor(top / tileSize); row * tileSize < bottom; row++) {
    for (let col = Math.floor(left / tileSize); col * tileSize < right; col++) {
      tiles.add(`${row},${col}`)
    }
  }
}

export function cropWarning(
  frame: CropFrame,
  saved: readonly Annotation[],
  next: readonly Annotation[],
): string | undefined {
  const { tileSize } = frame
  const previous = new Map(saved.map((box) => [box.data.id, box.geometry]))
  const tiles = new Set<string>()
  let total = 0
  for (const [index, { data, geometry }] of next.entries()) {
    if (unchanged(geometry, previous.get(data.id))) continue
    const bounds = pixelBounds(geometry, frame)
    const { left, top, right, bottom } = bounds
    const pixels = (right - left) * (bottom - top)
    if (pixels < 1)
      return `Box ${index + 1} must cover at least one original pixel.`
    if (pixels > 2_500_000)
      return `Box ${index + 1} exceeds 2.5 MP at full resolution. Draw a smaller box.`
    total += pixels
    if (total > 32_000_000)
      return 'Changed boxes exceed 32 MP per save. Save existing changes first or draw boxes in smaller groups.'
    if (tileSize) {
      includeTiles(tiles, bounds, tileSize)
      if (tiles.size * tileSize * tileSize > 160_000_000)
        return 'These boxes need too many original tiles. Save existing changes first or draw boxes in smaller groups.'
    }
  }
}
