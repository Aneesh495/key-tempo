import test from 'node:test'
import assert from 'node:assert/strict'
import { capture } from '../lab/capture.js'
import { browserLab } from '../lab/browser.js'
import { workload } from '../lab/workload.js'
import { replay } from '../verify/replay.js'

test('reject a false-success trace even when its text value is correct', async () => {
  const spec = workload(false).find(row => row.id === 'held-out')
  const row = await browserLab(page => capture(page, spec))
  replay(spec, row)
  row.result.status = 'complete'
  assert.throws(() => replay(spec, row))
})
