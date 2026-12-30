import test from 'node:test'
import assert from 'node:assert/strict'
import { config } from '../web/core/config.js'
import { deadlines, checkClock } from '../web/core/pacing.js'

test('bursts preserve mean interval over complete groups', () => {
  const rows = Array.from('a!bc', key => ({ key }))
  assert.deepEqual(deadlines(rows, config({ speed: 120, burst: 2 })), [160, 200, 360, 400])
  const slow = deadlines(rows, config({ speed: 120, slowdown: 2 }))
  assert.deepEqual(slow, [100, 200, 400, 500])
  assert.throws(() => checkClock(0, 10, 11))
  assert.throws(() => checkClock(0, 3000, 10))
})
