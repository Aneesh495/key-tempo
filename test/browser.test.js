import test from 'node:test'
import assert from 'node:assert/strict'
import { browserLab } from '../lab/browser.js'

test('browser demo uses its own live editor', async () => {
  await browserLab(async page => {
    await page.fill('[name=speed]', '1200')
    await page.click('#play')
    await page.waitForFunction(() => document.querySelector('#score').textContent.includes('complete'))
    assert.equal(await page.inputValue('#editor'), await page.textContent('#prompt'))
  })
})
