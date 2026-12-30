import test from 'node:test'
import assert from 'node:assert/strict'
import { capture } from '../lab/capture.js'
import { browserLab } from '../lab/browser.js'
import { workload } from '../lab/workload.js'
import { replay } from '../verify/replay.js'

test('replay decodes physical keys, validates corrections and rejects a fake deadline', async () => {
  await browserLab(async page => {
    for (const spec of workload(false).filter((row, i) => i % 180 === 5 || row.id === 'held-out')) {
      const row = await capture(page, spec)
      replay(spec, row)
      row.events[0].timing.due -= 1
      assert.throws(() => replay(spec, row), /fake_delay/)
    }
  })
})
