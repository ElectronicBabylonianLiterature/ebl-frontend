const { initialScripts, checkBudgets } = require('./checkBundleSizes')

const manifest = {
  'index.html': { file: 'entry.js', imports: ['shared'] },
  shared: { file: 'shared.js', imports: ['index.html'] },
  'src/router/corpusRoutes.tsx': { name: 'corpusRoutes', file: 'corpus.js' },
  'src/router/toolsRoutes.tsx': { name: 'toolsRoutes', file: 'tools.js' },
  'src/router/fragmentariumRoutes.tsx': {
    name: 'fragmentariumRoutes',
    file: 'library.js',
    imports: ['shared', 'viewer'],
    dynamicImports: ['pdf'],
  },
  viewer: { file: 'viewer.js', imports: ['shared'] },
  pdf: { file: 'pdf.js' },
}

test('counts shared scripts once and excludes on-demand exports', () => {
  expect(initialScripts(manifest, 'fragmentariumRoutes')).toEqual([
    'entry.js',
    'shared.js',
    'library.js',
    'viewer.js',
  ])
})

test('resolves generated manifest keys and skips matching CSS files', () => {
  const generated = {
    'index.html': { file: 'entry.js' },
    '_fragmentariumRoutes-abc.js': {
      file: 'static/fragmentariumRoutes-abc.js',
      imports: ['_viewer.js'],
    },
    '_viewer.js': { file: 'viewer.js' },
    styles: {
      file: 'static/fragmentariumRoutes-abc.css',
      name: 'fragmentariumRoutes',
    },
  }
  expect(initialScripts(generated, 'fragmentariumRoutes')).toEqual([
    'entry.js',
    'static/fragmentariumRoutes-abc.js',
    'viewer.js',
  ])
})

test('fails when multiple scripts match a route', () => {
  const duplicate = {
    ...manifest,
    extra: { file: 'static/corpusRoutes-123.js' },
  }
  expect(() => initialScripts(duplicate, 'corpusRoutes')).toThrow('found 2')
})

test('fails when a route disappears from the manifest', () => {
  expect(() => initialScripts(manifest, 'missing')).toThrow('missing')
})

test('compresses each script once across all budgets', () => {
  const read = jest.fn(() => 'export default 1')
  const [entry, library] = checkBudgets(manifest, read)
  expect(read).toHaveBeenCalledTimes(6)
  expect(entry.size).toBeGreaterThan(0)
  expect(library.size).toBe(entry.size * 2)
})
