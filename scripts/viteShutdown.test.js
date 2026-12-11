const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs')
const { get } = require('node:http')
const { createServer } = require('node:net')
const { stripVTControlCharacters } = require('node:util')
const { dirname, join, resolve } = require('node:path')
const { createInterface } = require('node:readline')
const { clearTimeout, setTimeout } = require('node:timers')

function requestIndexStatus(port) {
  return new Promise((resolve, reject) => {
    const request = get(
      { host: '127.0.0.1', port, agent: false, timeout: 5000 },
      (response) => {
        response.on('error', reject)
        response.on('end', () => resolve(response.statusCode))
        response.resume()
      },
    )
    request.on('error', reject)
    request.on('timeout', () =>
      request.destroy(new Error('Vite did not respond')),
    )
  })
}

async function checkDevelopmentServerShutdown({ signal, ci }) {
  // Exercise the real CLI and application config without prebundling the app
  // or sharing the active developer server's cache.
  const root = mkdtempSync(join(__dirname, '../.vite-shutdown-'))
  writeFileSync(join(root, 'package.json'), '{}')
  writeFileSync(join(root, 'index.html'), '<title>Shutdown fixture</title>')
  const cli = join(dirname(require.resolve('vite/package.json')), 'bin/vite.js')
  const child = spawn(
    process.execPath,
    [
      cli,
      root,
      '--config',
      resolve(__dirname, '../vite.config.mts'),
      '--host',
      '127.0.0.1',
      '--port',
      '0',
      '--strictPort',
    ],
    {
      env: {
        ...process.env,
        NODE_ENV: 'development',
        CI: ci ? 'true' : '',
        FORCE_COLOR: '0',
        HTTPS: 'false',
        BROWSER: 'none',
      },
      stdio: ['pipe', 'pipe', 'inherit'],
    },
  )
  const exited = once(child, 'close')
  const deadline = setTimeout(() => child.kill('SIGKILL'), 25000)
  try {
    let port
    const lines = createInterface({ input: child.stdout })
    for await (const line of lines) {
      const match = /http:\/\/127\.0\.0\.1:(\d+)/.exec(
        stripVTControlCharacters(line),
      )
      if (match) {
        port = Number(match[1])
        break
      }
    }
    expect(port).toBeGreaterThan(0)
    child.stdin.end()
    expect(await requestIndexStatus(port)).toBe(200)
    expect(child.kill(signal)).toBe(true)
    const expectedExit =
      process.platform === 'win32' || signal === 'SIGINT'
        ? [null, signal]
        : [143, null]
    expect(await exited).toEqual(expectedExit)
    const rebound = createServer()
    rebound.listen(port, '127.0.0.1')
    await once(rebound, 'listening')
    rebound.close()
    await once(rebound, 'close')
  } finally {
    clearTimeout(deadline)
    child.kill('SIGKILL')
    await exited
    rmSync(root, { recursive: true, force: true })
  }
}

test.each([
  { signal: 'SIGINT', ci: false },
  { signal: 'SIGTERM', ci: true },
])(
  'the development server survives stdin EOF and releases its port on $signal (CI=$ci)',
  checkDevelopmentServerShutdown,
  30000,
)
