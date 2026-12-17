const { mkdtempSync, rmSync, writeFileSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { join } = require('node:path')
const { loadEnv } = require('../config/load-env.cjs')

test.each(['development', 'production'])(
  '%s uses shell, mode-local, local, mode and base settings in order',
  (mode) => {
    const root = mkdtempSync(join(tmpdir(), 'ebl-env-'))
    try {
      writeFileSync(
        join(root, '.env'),
        'EBL_FIX_BASE=base\nEBL_FIX_MODE=base\n',
      )
      writeFileSync(
        join(root, `.env.${mode}`),
        'EBL_FIX_MODE=mode\nEBL_FIX_LOCAL=mode\n',
      )
      writeFileSync(
        join(root, '.env.local'),
        'EBL_FIX_MODE_LOCAL=local\nEBL_FIX_LOCAL=local\n',
      )
      writeFileSync(
        join(root, `.env.${mode}.local`),
        'JEST_WORKER_ID=file\nEBL_FIX_MODE_LOCAL=mode-local\nEBL_FIX_EXPANDED=$EBL_FIX_MODE_LOCAL\n',
      )
      expect(loadEnv(mode, root)).toMatchObject({
        JEST_WORKER_ID: process.env.JEST_WORKER_ID,
        EBL_FIX_MODE_LOCAL: 'mode-local',
        EBL_FIX_LOCAL: 'local',
        EBL_FIX_MODE: 'mode',
        EBL_FIX_BASE: 'base',
        EBL_FIX_EXPANDED: 'mode-local',
      })
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  },
)
