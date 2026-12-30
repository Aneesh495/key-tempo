import test from 'node:test'
import { browserLab } from '../lab/browser.js'
import { checkProbes } from '../verify/safety.js'

test('invalid and cancelled runs retain exactly one accepted edit', async () => {
  await browserLab(async page => {
    const rows = await page.evaluate(async () => (await import('/safety.js')).probes())
    checkProbes(rows)
  })
})
