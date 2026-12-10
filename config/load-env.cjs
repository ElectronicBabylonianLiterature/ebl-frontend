const { existsSync, readFileSync } = require('node:fs')
const { join } = require('node:path')
const { parse } = require('dotenv')
const { expand } = require('dotenv-expand')

// Keep the established precedence: local overrides win over the mode defaults.
function loadEnv(mode, root = process.cwd()) {
  const env = { ...process.env }
  const files = [`.env.${mode}.local`]
  if (mode !== 'test') files.push('.env.local')
  files.push(`.env.${mode}`, '.env')
  for (const file of files) {
    const path = join(root, file)
    if (existsSync(path)) {
      expand({ parsed: parse(readFileSync(path)), processEnv: env })
    }
  }
  return env
}

module.exports = { loadEnv }
