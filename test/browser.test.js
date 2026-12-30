import test from 'node:test'
import assert from 'node:assert/strict'
import { browserLab } from '../lab/browser.js'

test('a private passage supports side-by-side comparison and a text-free download', async () => {
  await browserLab(async page => {
    await page.click('#custom')
    await page.fill('#source', 'Sail.')
    await page.click('#human')
    await page.keyboard.type('Sail.')
    await page.click('#play')
    await page.waitForFunction(() => document.querySelectorAll('#runs tr').length === 2)
    await page.click('summary')
    const download = page.waitForEvent('download')
    await page.click('#export')
    const file = await download
    const data = await (await file.createReadStream()).toArray()
    const json = Buffer.concat(data).toString()
    assert.equal(json.includes('Sail'), false)
    assert.deepEqual(JSON.parse(json).runs.map(row => row.actor), ['Practice', 'Bot'])
    await page.click('#reset')
    assert.equal(await page.locator('#runs tr').count(), 0)
  })
})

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

test('copy and touch mode keep their input boundaries', async () => {
  await browserLab(async page => {
    await page.click('#custom')
    await page.fill('#source', 'é 👋🏽')
    await page.selectOption('[name=mode]', 'copy')
    await page.click('#play')
    assert.equal(await page.inputValue('#editor'), 'é 👋🏽')
    assert.equal(await page.textContent('#wpm'), '0')
    await page.selectOption('[name=mode]', 'key')
    await page.selectOption('[name=layout]', 'touch')
    await page.click('#human')
    for (const key of ['é', 'Space', '👋🏽']) await page.getByRole('button', { name: key, exact: true }).click()
    assert.equal(await page.textContent('#score'), 'complete')
    assert.equal(await page.textContent('#count'), '3/3')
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
