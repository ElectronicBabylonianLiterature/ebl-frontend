const { resolve } = require('node:path')
const { loadEnv } = require('./load-env.cjs')

process.env.NODE_ENV = 'test'
process.env.BABEL_ENV = 'test'
process.env.PUBLIC_URL = ''
Object.assign(process.env, loadEnv('test'))

const args = process.argv.slice(2)
const explicitRunMode = args.some((arg) =>
  /^(?:--(?:watch(?:All)?|ci|listTests|showConfig|runTestsByPath|findRelatedTests|onlyChanged|onlyFailures|help|version)(?:=|$)|-[ohv]$)/.test(arg),
)
if (!process.env.CI && process.stdin.isTTY && !explicitRunMode) {
  args.push('--watch')
}

require('jest').run(['--config', resolve(__dirname, '../jest.config.cjs'), ...args])
