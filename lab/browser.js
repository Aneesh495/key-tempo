import { chromium } from 'playwright-core'
import { listen } from '../bin/serve.js'

export async function browserLab(callback) {
  const server = await listen(0)
  const origin = 'http://127.0.0.1:' + server.address().port
  let browser
  try {
    browser = await chromium.launch({ timeout: 20000 })
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
    page.setDefaultTimeout(5000)
    await page.route('**/*', route => {
      if (new URL(route.request().url()).origin === origin) return route.continue()
      return route.abort()
    })
    await page.goto(origin)
    return await callback(page, browser.version())
  } finally {
    await browser?.close()
    server.close()
  }
}
