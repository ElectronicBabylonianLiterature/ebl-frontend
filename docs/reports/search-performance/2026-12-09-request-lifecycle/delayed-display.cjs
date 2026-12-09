const fs = require('node:fs/promises')
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_EXECUTABLE,
    headless: true,
  })
  const page = await browser.newPage({ serviceWorkers: 'block' }),
    web = 'http://127.0.0.1:' + (process.argv[3] || 3000),
    api = 'http://127.0.0.1:8001'
  const paths = [],
    checks = []
  try {
    let allowDisplay
    const gate = new Promise((resolve) => {
      allowDisplay = resolve
    })
    let firstDisplay
    const pending = new Promise((resolve) => {
      firstDisplay = resolve
    })
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url())
      if (![web, api].includes(url.origin)) return route.abort()
      if (url.origin === api && url.pathname.endsWith('/display')) {
        firstDisplay()
        await gate
      }
      return route.continue().catch(() => {})
    })
    page.on('request', (req) => {
      const url = new URL(req.url())
      if (url.origin === api) paths.push(url.pathname)
    })
    await page.goto(
      web + '/library/search?transliteration=SIK%E2%82%82#library',
      { waitUntil: 'domcontentloaded' },
    )
    const panel = page.getByRole('tabpanel')
    await panel.getByText(/2,753 matching lines/).waitFor()
    const expand = page
      .getByRole('button', { name: /Show (\d+ )?more matching lines/ })
      .first()
    await expand.click()
    await page
      .getByRole('button', { name: 'Collapse matching lines' })
      .first()
      .waitFor()
    await page.getByRole('tab', { name: 'Corpus', exact: true }).click()
    await panel.getByText(/45 matching line variants/).waitFor()
    await Promise.race([
      pending,
      new Promise((_, reject) =>
        setTimeout(() => reject(Error('No pending display')), 8000),
      ),
    ])
    await page.getByRole('tab', { name: 'Library', exact: true }).click()
    await page
      .getByRole('button', { name: 'Collapse matching lines' })
      .first()
      .waitFor()
    checks.push('Completed Library expansion retained')
    allowDisplay()
    await page.waitForTimeout(1000)
    if (paths.some((p) => /\/lines\/\d+$/.test(p)))
      throw Error('Hidden score hydration started')
    checks.push('Late display generated no hidden score hydration')
    await page.getByRole('tab', { name: 'Corpus', exact: true }).click()
    await panel
      .locator('.fragment-result__match-info.text-secondary a:visible')
      .first()
      .waitFor()
    checks.push('Corpus display retried after tab revisit')
  } finally {
    await fs.writeFile(
      process.argv[2],
      JSON.stringify({ checks, paths }, null, 2),
    )
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
