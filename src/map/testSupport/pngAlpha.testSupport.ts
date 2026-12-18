import { inflateSync } from 'zlib'

const SIGNATURE = '89504e470d0a1a0a'

function paeth(left: number, up: number, upLeft: number): number {
  const estimate = left + up - upLeft
  const [a, b, c] = [left, up, upLeft].map((value) =>
    Math.abs(estimate - value),
  )
  return a <= b && a <= c ? left : b <= c ? up : upLeft
}

function predictor(
  filter: number,
  left: number,
  up: number,
  upLeft: number,
): number {
  switch (filter) {
    case 0:
      return 0
    case 1:
      return left
    case 2:
      return up
    case 3:
      return Math.floor((left + up) / 2)
    case 4:
      return paeth(left, up, upLeft)
    default:
      throw new Error(`Unknown PNG filter ${filter}`)
  }
}

export interface PngSummary {
  readonly width: number
  readonly height: number
  readonly hasVisiblePixel: boolean
}

export function summarizeRgbaPng(file: Buffer): PngSummary {
  if (file.subarray(0, 8).toString('hex') !== SIGNATURE)
    throw new Error('Not a PNG file')
  const chunks: Buffer[] = []
  let width = 0
  let height = 0
  for (let offset = 8; offset < file.length; ) {
    const length = file.readUInt32BE(offset)
    const type = file.toString('ascii', offset + 4, offset + 8)
    const data = file.subarray(offset + 8, offset + 8 + length)
    if (type === 'IHDR') {
      width = data.readUInt32BE(0)
      height = data.readUInt32BE(4)
      if (data[8] !== 8 || data[9] !== 6 || data[12] !== 0)
        throw new Error('Expected a non-interlaced 8-bit RGBA PNG')
    }
    if (type === 'IDAT') chunks.push(data)
    offset += length + 12
  }
  const raw = inflateSync(Buffer.concat(chunks))
  const stride = width * 4
  let previous = new Uint8Array(stride)
  let hasVisiblePixel = false
  for (let row = 0; row < height; row++) {
    const start = row * (stride + 1)
    const filter = raw[start]
    const current = new Uint8Array(stride)
    for (let index = 0; index < stride; index++) {
      const left = index >= 4 ? current[index - 4] : 0
      const upLeft = index >= 4 ? previous[index - 4] : 0
      current[index] =
        (raw[start + 1 + index] +
          predictor(filter, left, previous[index], upLeft)) &
        0xff
      if (index % 4 === 3 && current[index] > 0) hasVisiblePixel = true
    }
    previous = current
  }
  return { width, height, hasVisiblePixel }
}
