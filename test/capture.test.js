import test from 'node:test'
import assert from 'node:assert/strict'
import { capture } from '../lab/capture.js'
import { browserLab } from '../lab/browser.js'
import { replay } from '../verify/replay.js'
import { workload } from '../lab/workload.js'

test('capture stops at the held-out focus transition and observes trusted key events', async () => {
  const cases = workload(false)
  await browserLab(async page => {
    const challenge = await capture(page, cases.find(spec => spec.id === 'held-out'))
    assert.equal(challenge.result.status, 'focus_lost')
    assert.equal(challenge.result.received, 23)
    const spec = cases.find(row => row.id === 'control')
    const accelerated = { ...spec, options: { ...spec.options, speed: 1200 } }
    const control = await capture(page, accelerated)
    replay(accelerated, control)
    assert.equal(control.result.exact, true)
    assert.ok(control.events.every(({ pair }) => pair.key.trusted && pair.edit.trusted))
    const fast = cases.find(row => row.id === 'keyboard-1200-0')
    const burst = await capture(page, fast)
    replay(fast, burst)
    assert.equal(burst.events.find(row => row.pair.key.key === '!').pair.key.shift, true)
    burst.schedule[0].returned = burst.schedule[0].sent - 1
    assert.throws(() => replay(fast, burst))
  })
})
