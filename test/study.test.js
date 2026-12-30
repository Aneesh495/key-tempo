import test from 'node:test'
import assert from 'node:assert/strict'
import { browserLab } from '../lab/browser.js'
import { verifyStudy } from '../verify/study.js'

test('the voluntary study exports timing and match bits without recording participant letters', async () => {
  await browserLab(async page => {
    await page.click('a[href="/study.html"]')
    await page.click('#practice')
    await page.keyboard.press('x')
    await page.keyboard.press('Backspace')
    await page.keyboard.press('Shift+KeyS')
    await page.keyboard.type('low hand.')
    assert.equal(await page.textContent('#score'), 'complete', 'Study did not complete after typing the control')
    await page.click('#bot')
    await page.waitForFunction(() => !document.querySelector('#save').disabled)
    const download = page.waitForEvent('download')
    await page.click('#save')
    const file = await download
    const bytes = await (await file.createReadStream()).toArray()
    const json = Buffer.concat(bytes).toString()
    assert.equal(json.includes('Slow hand.'), false)
    const report = JSON.parse(json)
    const verified = verifyStudy(report)
    assert.equal(verified.participant.mistakes, 1)
    assert.equal(verified.participant.erased, 1)
    assert.equal(verified.bot.correct, 10)
    assert.equal(verified.slowControl, false)
    report.runs[0].events[0].match = true
    assert.throws(() => verifyStudy(report))
    await page.click('#reset')
    assert.equal(await page.locator('#runs tr').count(), 0)
  })
})
