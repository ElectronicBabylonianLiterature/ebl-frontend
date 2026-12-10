const { spawn } = require('node:child_process')
const { once } = require('node:events')
const { mkdtempSync, rmSync, writeFileSync } = require('node:fs')
const { createServer } = require('node:net')
const { stripVTControlCharacters } = require('node:util')
const { dirname, join, resolve } = require('node:path')
const { createInterface } = require('node:readline')
const { clearTimeout, setTimeout } = require('node:timers')

test('the development server stops and releases its listening port', async () => {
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
        CI: 'true',
        FORCE_COLOR: '0',
        HTTPS: 'false',
        BROWSER: 'none',
      },
      stdio: ['ignore', 'pipe', 'inherit'],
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
    child.kill('SIGTERM')
    // Windows terminates a process directly when sent SIGTERM. POSIX runs
    // Vite's server.close() before returning 128 + SIGTERM (15).
    expect(await exited).toEqual(
      process.platform === 'win32' ? [null, 'SIGTERM'] : [143, null],
    )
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
}, 30000)
