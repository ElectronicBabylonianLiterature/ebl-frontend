const { resolve } = require('node:path')
const { spawnSync } = require('node:child_process')
const { loadEnv } = require('./load-env.cjs')

process.env.NODE_ENV = 'test'
process.env.BABEL_ENV = 'test'
process.env.PUBLIC_URL = ''
Object.assign(process.env, loadEnv('test'))

const args = process.argv.slice(2)
const explicitRunMode = args.some((arg) =>
  /^(?:--(?:watch(?:All)?|ci|listTests|showConfig|runTestsByPath|findRelatedTests|onlyChanged|onlyFailures|help|version)(?:=|$)|-[ohv]$)/.test(
    arg,
  ),
)
if (!process.env.CI && process.stdin.isTTY && !explicitRunMode) {
  const tracksChanges =
    spawnSync('git', ['rev-parse', '--is-inside-work-tree'], {
      stdio: 'ignore',
    }).status === 0 ||
    spawnSync('hg', ['root'], { stdio: 'ignore' }).status === 0
  args.push(tracksChanges ? '--watch' : '--watchAll')
}

require('jest').run([
  '--config',
  resolve(__dirname, '../jest.config.cjs'),
  ...args,
])
