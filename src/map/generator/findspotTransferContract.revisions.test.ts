import fs from 'fs'
import path from 'path'
import {
  artifactPath,
  hashFile,
  makeWorkDir,
  outputHashes,
  readJson,
  runGenerator,
  writeJson,
} from 'map/generator/findspotGeneratorTestSupport'
import {
  transferContract,
  writeTransferContract,
} from 'map/generator/findspotTransferContract.testSupport'

interface MappingRow {
  readonly matchMethod: string
  sourceRevision: string
}

function exportWithRevisions(site: string, sourceRevision: string) {
  const directory = makeWorkDir()
  const contract = transferContract(directory)
  runGenerator(directory)
  const before = outputHashes(directory)
  const file = artifactPath(directory, site, 'findspot_polygon_mappings')
  const rows = readJson<MappingRow[]>(file)
  rows[0].sourceRevision = sourceRevision
  writeJson(file, rows)
  contract.fileChecksums[path.basename(file)] = hashFile(file)
  writeTransferContract(directory, contract)
  return { directory, before, row: rows[0] }
}

it('accepts a later export whose curated rows keep their review revision', () => {
  const { directory, row } = exportWithRevisions('emar', 'reviewed-earlier')
  expect(row.matchMethod).toBe('curated')
  expect(() => runGenerator(directory)).not.toThrow()
  const manifest = readJson<{
    sites: Record<string, { artifactSourceRevision: string }>
  }>(path.join(directory, 'manifest.json'))
  expect(manifest.sites.EMAR.artifactSourceRevision).toBe('fixture-v1')
})

it.each([
  ['an automatic mapping from another revision', 'assur', 'other-revision'],
  ['a curated mapping without a revision', 'emar', ' '],
])(
  'rejects %s before replacing any published output',
  (_label, site, revision) => {
    const { directory, before } = exportWithRevisions(site, revision)
    const manifest = fs.readFileSync(path.join(directory, 'manifest.json'))
    expect(() => runGenerator(directory)).toThrow()
    expect(outputHashes(directory)).toEqual(before)
    expect(fs.readFileSync(path.join(directory, 'manifest.json'))).toEqual(
      manifest,
    )
  },
)
