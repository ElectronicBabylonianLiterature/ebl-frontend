// Real Firefox/Chrome-style API traffic from the normal frontend, using Chrome here.
const fs = require('node:fs/promises')
const { chromium } = require(process.env.PLAYWRIGHT_CORE || 'playwright-core')

const port = process.argv[2] || '13000'
const frontend = `http://127.0.0.1:${port}`
const api = 'http://127.0.0.1:8001'

async function observe(browser) {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  const page = await context.newPage()
  await context.route('**/*', (route) => {
    const origin = new URL(route.request().url()).origin
    return [frontend, api].includes(origin) ? route.continue() : route.abort()
  })
  const start = Date.now()
  const at = () => Date.now() - start
  const events = []
  const actions = []
  const record = (event, request, details = {}) => {
    const url = new URL(request.url())
    if (url.origin === api)
      events.push({
        event,
        path: url.pathname + url.search,
        ms: at(),
        ...details,
      })
  }
  page.on('request', (request) => record('request', request))
  page.on('response', (response) =>
    record('response', response.request(), { status: response.status() }),
  )
  page.on('requestfinished', async (request) => {
    if (new URL(request.url()).origin !== api) return
    const sizes = await request.sizes().catch(() => null)
    record('finished', request, {
      bytes: sizes ? sizes.responseBodySize : null,
    })
  })
  page.on('requestfailed', (request) =>
    record('failed', request, { reason: request.failure()?.errorText }),
  )
  const tab = (name) => page.getByRole('tab', { name, exact: true })
  const active = page.getByRole('tabpanel')
  const summary = active.locator('.fragment-result__match-info:visible').first()
  const usable = active
    .locator(
      '.fragment-result__preview:visible, .fragment-result__match-info.text-secondary a:visible',
    )
    .first()
  const input = page.getByRole('textbox', { name: 'Transliteration' })
  const submit = page.getByRole('button', { name: 'Search', exact: true })
  const primary = (url, criterion) => {
    const parsed = new URL(url)
    return (
      parsed.origin === api &&
      /\/(fragments|corpus)\/query$/.test(parsed.pathname) &&
      parsed.searchParams.get('transliteration') === criterion
    )
  }
  async function current(label, navigate, text) {
    const began = at()
    await navigate()
    const result = text ? summary.filter({ hasText: text }) : summary
    await result.waitFor({ timeout: 35000 })
    const content = await result.innerText()
    const summaryMs = at() - began
    await usable.waitFor({ timeout: 15000 })
    actions.push({
      label,
      start: began,
      summary_ms: summaryMs,
      usable_ms: at() - began,
      text: content,
    })
  }
  let error
  try {
    await current('initial Library', () =>
      page.goto(
        frontend + '/library/search?transliteration=SIK%E2%82%82#library',
        {
          waitUntil: 'domcontentloaded',
        },
      ),
    )
    const expand = page
      .getByRole('button', { name: /Show (\d+ )?more matching lines/ })
      .first()
    if (await expand.count()) {
      const began = at()
      await expand.click()
      await page
        .getByRole('button', { name: 'Collapse matching lines', exact: true })
        .first()
        .waitFor({ timeout: 10000 })
      actions.push({
        label: 'expand Library',
        start: began,
        summary_ms: at() - began,
      })
    }
    await current(
      'switch Corpus',
      async () => {
        await tab('Corpus').click()
        await page.waitForURL(/#corpus$/, { timeout: 10000 })
      },
      /chapters/i,
    )
    await current(
      'switch Library',
      async () => {
        await tab('Library').click()
        await page.waitForURL(/#library$/, { timeout: 10000 })
      },
      /2,753/,
    )
    for (const criterion of ['MUNSUB', 'ma', 'AN']) {
      const began = at()
      const sent = page.waitForRequest(
        (request) => primary(request.url(), criterion),
        { timeout: 12000 },
      )
      await input.fill(criterion)
      await submit.click()
      await sent
      actions.push({
        label: 'replace ' + criterion,
        start: began,
        sent_ms: at() - began,
      })
    }
    await current('final replacement summary', async () => {}, /172,662/)
    const before = page.url()
    await current(
      'browser back',
      async () => {
        await page.evaluate(() => history.back())
        await page.waitForURL((url) => url.href !== before, { timeout: 10000 })
      },
      /87,628/,
    )
    await current(
      'browser forward',
      async () => {
        await page.evaluate(() => history.forward())
        await page.waitForURL(before, { timeout: 10000 })
      },
      /172,662/,
    )
    await page.waitForTimeout(1000)
  } catch (failure) {
    error = failure.message
  } finally {
    await context.close()
  }
  return { started_at: new Date(start).toISOString(), actions, events, error }
}

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_EXECUTABLE,
    headless: true,
    args: ['--disable-background-networking'],
  })
  try {
    const result = await observe(browser)
    await fs.writeFile(
      process.argv[3],
      JSON.stringify({ browser: browser.version(), ...result }, null, 2) + '\n',
    )
    if (result.error) {
      console.error(result.error)
      process.exitCode = 1
    }
  } finally {
    await browser.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
