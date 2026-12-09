const fs = require('node:fs/promises')
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_EXECUTABLE,
    headless: true,
  })
  const web = 'http://127.0.0.1:' + (process.argv[3] || '3000'),
    api = 'http://127.0.0.1:8001'
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    serviceWorkers: 'block',
  })
  const events = [],
    checks = []
  try {
    await page.route('**/*', (route) =>
      [web, api].includes(new URL(route.request().url()).origin)
        ? route.continue()
        : route.abort(),
    )
    page.on('request', (r) => {
      if (r.url().startsWith(api)) events.push(new URL(r.url()).pathname)
    })
    await page.goto(
      web + '/library/search?transliteration=SIK%E2%82%82#corpus',
      { waitUntil: 'domcontentloaded' },
    )
    const corpus = page.getByRole('tab', { name: 'Corpus', exact: true }),
      library = page.getByRole('tab', { name: 'Library', exact: true })
    const panel = page.getByRole('tabpanel')
    await panel.getByText(/45 matching line variants/).waitFor()
    if (events.includes('/fragments/query'))
      throw Error('inactive Library fetched')
    checks.push('Direct Corpus link and exact total without Library request')
    await corpus.focus()
    await page.keyboard.press('ArrowLeft')
    await panel.getByText(/2,753 matching lines/).waitFor()
    if (!(await library.evaluate((el) => el === document.activeElement)))
      throw Error('keyboard focus lost')
    checks.push('Arrow key activates and focuses Library')
    const next = panel.getByRole('link', { name: /Next/i }).first()
    await next.click({ timeout: 5000 })
    await panel.getByText(/Showing documents 51-100/).waitFor()
    checks.push('Second Library page keeps original count')
    await page.goBack()
    await panel.getByText(/Showing documents 1-50/).waitFor()
    checks.push('History restores first page')
  } finally {
    await fs.writeFile(
      process.argv[2],
      JSON.stringify({ checks, events }, null, 2),
    )
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
