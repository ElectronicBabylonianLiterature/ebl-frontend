const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { gzipSync } = require('node:zlib')

const budgets = {
  'index.html': 850000,
  'src/router/fragmentariumRoutes.tsx': 1400000,
  'src/router/corpusRoutes.tsx': 920000,
  'src/router/toolsRoutes.tsx': 920000,
}

function initialScripts(manifest, route) {
  const files = new Set()
  function visit(key) {
    const chunk = manifest[key]
    if (!chunk) throw new Error(`Missing Vite manifest entry: ${key}`)
    if (files.has(chunk.file)) return
    files.add(chunk.file)
    for (const dependency of chunk.imports ?? []) visit(dependency)
  }
  visit('index.html')
  visit(route)
  return [...files]
}

function checkBudgets(manifest, readScript) {
  const sizes = new Map()
  function compressedSize(file) {
    if (!sizes.has(file)) sizes.set(file, gzipSync(readScript(file)).length)
    return sizes.get(file)
  }
  return Object.entries(budgets).map(([route, limit]) => {
    const size = initialScripts(manifest, route).reduce(
      (total, file) => total + compressedSize(file),
      0,
    )
    return { route, size, limit }
  })
}

if (require.main === module) {
  const root = join(__dirname, '../build')
  const manifest = JSON.parse(
    readFileSync(join(root, '.vite/manifest.json'), 'utf8'),
  )
  const results = checkBudgets(manifest, (file) =>
    readFileSync(join(root, file)),
  )
  for (const { route, size, limit } of results) {
    console.log(`${route} — ${size} / ${limit} bytes of gzipped JavaScript`)
    if (size > limit) {
      console.error(`JavaScript budget exceeded for ${route}`)
      process.exitCode = 1
    }
  }
}

module.exports = { initialScripts, checkBudgets }
