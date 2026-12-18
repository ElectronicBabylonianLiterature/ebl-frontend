import fs from 'fs'
import path from 'path'
import { decodeHistoricalMaps } from 'map/domain/historicalMaps'
import { summarizeRgbaPng } from 'map/testSupport/pngAlpha.testSupport'

const PUBLIC = path.resolve(__dirname, '../../../public')
const catalog = JSON.parse(
  fs.readFileSync(path.join(PUBLIC, 'historical-maps/catalog.json'), 'utf8'),
)
const maps = decodeHistoricalMaps(catalog)
const emarPlans = maps.filter(({ id }) => id.startsWith('emar-'))

function tileX(longitude: number, zoom: number): number {
  return Math.floor(((longitude + 180) / 360) * 2 ** zoom)
}

function tileY(latitude: number, zoom: number): number {
  const radians = (latitude * Math.PI) / 180
  return Math.floor(
    ((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2) * 2 ** zoom,
  )
}

function tileFiles(map: (typeof maps)[number]): string[] {
  const [west, south, east, north] = map.bounds
  const files: string[] = []
  for (let zoom = map.minZoom; zoom <= map.maxZoom; zoom++)
    for (let x = tileX(west, zoom); x <= tileX(east, zoom); x++)
      for (let y = tileY(north, zoom); y <= tileY(south, zoom); y++)
        files.push(
          path.join(
            PUBLIC,
            map.tileUrl
              .replace('{z}', String(zoom))
              .replace('{x}', String(x))
              .replace('{y}', String(y)),
          ),
        )
  return files
}

it('decodes the committed catalog with the three Emar plans', () => {
  expect(emarPlans.map(({ title }) => title)).toEqual([
    'Faist & Finkbeiner 2002, Emar, general plan',
    'Emar, 1999 season — Finkbeiner 2001, BaM 32',
    'Emar, 2001 season — Finkbeiner 2002, BaM 33',
  ])
})

it.each(emarPlans.map((map) => [map.id, map] as const))(
  'serves an image for every tile of %s within its bounds',
  (_id, map) => {
    const files = tileFiles(map)
    expect(files.filter((file) => !fs.existsSync(file))).toEqual([])
    const summaries = files.map((file) =>
      summarizeRgbaPng(fs.readFileSync(file)),
    )
    expect(
      summaries.every(({ width, height }) => width === 256 && height === 256),
    ).toBe(true)
    expect(summaries.some(({ hasVisiblePixel }) => hasVisiblePixel)).toBe(true)
    expect(summaries.some(({ hasVisiblePixel }) => !hasVisiblePixel)).toBe(true)
  },
)
