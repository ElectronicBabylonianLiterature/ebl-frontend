const { initialScripts, checkBudgets } = require('./checkBundleSizes')

const manifest = {
  'index.html': { file: 'entry.js', imports: ['shared'] },
  shared: { file: 'shared.js', imports: ['index.html'] },
  'src/router/corpusRoutes.tsx': { file: 'corpus.js' },
  'src/router/toolsRoutes.tsx': { file: 'tools.js' },
  'src/router/fragmentariumRoutes.tsx': {
    file: 'library.js',
    imports: ['shared', 'viewer'],
    dynamicImports: ['pdf'],
  },
  viewer: { file: 'viewer.js', imports: ['shared'] },
  pdf: { file: 'pdf.js' },
}

test('counts shared scripts once and excludes on-demand exports', () => {
  expect(
    initialScripts(manifest, 'src/router/fragmentariumRoutes.tsx'),
  ).toEqual(['entry.js', 'shared.js', 'library.js', 'viewer.js'])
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
