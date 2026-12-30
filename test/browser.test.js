import test from 'node:test'
import assert from 'node:assert/strict'
import { browserLab } from '../lab/browser.js'

test('practice remaps physical Dvorak keys and stops on focus loss', async () => {
  await browserLab(async page => {
    await page.click('#custom')
    await page.fill('#source', 'ee')
    await page.selectOption('[name=layout]', 'dvorak')
    await page.click('#human')
    await page.keyboard.press('d')
    assert.equal(await page.inputValue('#editor'), 'e')
    await page.locator('#metric').focus()
    assert.equal(await page.textContent('#score'), 'focus lost')
    await page.keyboard.press('d')
    assert.equal(await page.inputValue('#editor'), 'e')
  })
})

test('browser demo uses its own live editor', async () => {
  await browserLab(async page => {
    await page.fill('[name=speed]', '1200')
    await page.click('#play')
    await page.waitForFunction(() => document.querySelector('#score').textContent.includes('complete'))
    assert.equal(await page.inputValue('#editor'), await page.textContent('#prompt'))
  })
})
