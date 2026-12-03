const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const { createRequire } = require('node:module');

const [mode, raw, output, status] = process.argv.slice(2);
const repo = process.cwd();
const localRequire = createRequire(path.join(repo, 'package.json'));
const { createCoverageMap } = localRequire('istanbul-lib-coverage');
const read = (file) => fs.existsSync(path.join(raw, file)) ? fs.readFileSync(path.join(raw, file), 'utf8') : '';
const readJson = (file) => read(file) ? JSON.parse(read(file)) : null;
const relative = (file) => path.relative(repo, file).split(path.sep).join('/');
function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalize(value[key])]));
  }
  return value;
}
const digest = value => createHash('sha256').update(JSON.stringify(canonicalize(value))).digest('hex');
const caseFiles = new Set([
  'src/map/maplibre/useExcavationPolygonIndex.lifecycle.test.tsx',
  'src/common/utils/abortError.test.ts',
  'src/fragmentarium/application/FragmentService.existence.test.ts',
  'src/bibliography/application/BibliographyService.partial-errors.test.ts',
]);
function title(file, name) {
  if (!caseFiles.has(file)) return name;
  return name.split('\n').filter(line => !/^\s+at .*(?:\/node_modules\/jest-(?:runtime|runner|circus)\/|\(node:internal\/process\/task_queues:)/.test(line)).join('\n');
}
const ordered = items => items.map(item => JSON.stringify(item)).sort();
const oomKills = file => Number(read(file).match(/^oom_kill (\d+)/m)?.[1] ?? NaN);
const config = readJson('config.json').globalConfig;
const log = read('jest.log');
const [wallSeconds, peakProcessRssKiB, userCpuSeconds, systemCpuSeconds] = read('time').trim().split('\n').at(-1).split(' ').map(Number);
const samples = read('rss').trim().split('\n').filter(Boolean).map(sample => sample.split(' ').map(Number));
const result = readJson('jest.json');
const manifest = readJson('manifest.json').map(relative).sort();
const coveragePath = path.join(raw, 'coverage', 'coverage-final.json');
const report = fs.existsSync(coveragePath) ? JSON.parse(fs.readFileSync(coveragePath, 'utf8')) : null;
const scopes = Object.keys(config.coverageThreshold).filter(key => key !== 'global').map(key => path.resolve(repo, key));
const summary = {
  mode,
  trial: process.env.BENCH_TRIAL ?? null,
  sha: execFileSync('git', ['rev-parse', 'HEAD'], {encoding:'utf8'}).trim(),
  runId: process.env.GITHUB_RUN_ID ?? null,
  node: process.version,
  jestVersion: localRequire('jest/package.json').version,
  yarn: execFileSync('yarn', ['--version'], {encoding:'utf8'}).trim(),
  platform: { image: process.env.ImageOS ?? 'Debian bookworm container', imageVersion: process.env.ImageVersion ?? null, arch: os.arch(), cpu: os.cpus()[0].model, availableCpus: os.availableParallelism(), memoryBytes: os.totalmem() },
  config: { workers: config.maxWorkers, detectOpenHandles: config.detectOpenHandles, forceExit: config.forceExit, coverageProvider: config.coverageProvider, thresholdSha256: digest(config.coverageThreshold), scopedKeys: scopes.length },
  wallSeconds,
  peakProcessRssKiB,
  sampledProcessTreeRssKiB: samples.length ? Math.max(...samples.map(([rss]) => rss)) : null,
  sampledPeakJestWorkers: samples.length ? Math.max(...samples.map(([, workers]) => workers)) : null,
  userCpuSeconds,
  systemCpuSeconds,
  oomKills: oomKills('memory-after') - oomKills('memory-before'),
  exit: Number(status),
  snapshotsUnchanged: read('snapshots-before') === read('snapshots-after'),
  snapshotFileIdentitySha256: digest(read('snapshots-before')),
  warningLines: log.split('\n').filter(line => /Jest has detected the following|worker process has failed to exit gracefully|Cannot log after tests are done|environment has been torn down|Jest did not exit|Force exiting Jest:|console\.(?:error|warn)|heap out of memory/i.test(line)).map(line => line.trim()),
};
if (result) {
  const suites = result.testResults.map(suite => [relative(suite.name), suite.status]);
  const rawCases = result.testResults.flatMap(suite => suite.assertionResults.map(test => [relative(suite.name), test.fullName, test.status]));
  const cases = rawCases.map(([file, name, testStatus]) => [file, title(file, name), testStatus]);
  summary.jest = {
    success: result.success,
    totalSuites: result.numTotalTestSuites,
    passedSuites: result.numPassedTestSuites,
    totalTests: result.numTotalTests,
    passedTests: result.numPassedTests,
    pendingTests: result.numPendingTests,
    todoTests: result.numTodoTests,
    failedCases: cases.filter(test => test[2] === 'failed'),
    suiteStatusSha256: digest(ordered(suites)),
    resultOrderSha256: digest(suites.map(suite => suite[0])),
    discoverySha256: digest(manifest),
    ranFullManifest: JSON.stringify(suites.map(suite => suite[0]).sort()) === JSON.stringify(manifest),
    caseStatusSha256: digest(ordered(cases)),
    rawCaseStatusSha256: digest(ordered(rawCases)),
    normalizedDistinctCountMatches: new Set(ordered(cases)).size === new Set(ordered(rawCases)).size,
    snapshots: result.snapshot,
  };
}
if (report) {
  const locations = {};
  const rawCounters = {};
  const hits = {};
  const hit = value => Array.isArray(value) ? value.map(hit) : value > 0;
  for (const [file, data] of Object.entries(report)) {
    const key = relative(file);
    locations[key] = { statements: data.statementMap, functions: data.fnMap, branches: data.branchMap };
    rawCounters[key] = { statements: data.s, functions: data.f, branches: data.b };
    hits[key] = Object.fromEntries(Object.entries(rawCounters[key]).map(([kind, counts]) => [kind, Object.fromEntries(Object.entries(counts).map(([id, value]) => [id, hit(value)]))]));
  }
  const coverage = createCoverageMap(report);
  const allFiles = coverage.getCoverageSummary().toJSON();
  coverage.filter(file => scopes.every(scope => !file.startsWith(scope)));
  summary.coverage = { files: Object.keys(locations).length, sourceLocationsSha256: digest(locations), rawCountsSha256: digest(rawCounters), coveredLocationsSha256: digest(hits), allFiles, globalScope: coverage.getCoverageSummary().toJSON() };
}
fs.writeFileSync(path.join(output, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
console.log(JSON.stringify({ mode, wallSeconds, exit: summary.exit, testCount: summary.jest?.passedTests, warnings: summary.warningLines, memoryKiB: summary.sampledProcessTreeRssKiB }));
const run = summary.jest;
const passedAllTests = run?.success && run.totalSuites === run.passedSuites && run.totalTests === run.passedTests;
const snapshotsMatch = summary.snapshotsUnchanged && run && run.snapshots.matched === run.snapshots.total;
if (summary.exit || !passedAllTests || !run.ranFullManifest || !run.normalizedDistinctCountMatches || !snapshotsMatch || !summary.coverage || summary.warningLines.length || summary.oomKills > 0) process.exitCode = 1;
