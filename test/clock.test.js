import test from 'node:test'
import assert from 'node:assert/strict'
import { NativeClock } from '../lab/clock.js'

test('native receipt alignment respects both calibration and the actual exchange', () => {
  const clock = new NativeClock()
  clock.sample(10, 100, 14)
  clock.sample(30, 119, 33)
  const pair = clock.align({ key: { time: 130 }, edit: { time: 131 } }, 42, 44)
  assert.equal(pair.key.time, 42.5)
  assert.equal(pair.edit.time, 43.5)
  assert.equal(pair.edit.nativeTime, 131)
  assert.throws(() => clock.align({ key: { time: 130 }, edit: { time: 131 } }, 50, 52), { code: 'clock_order' })
  assert.throws(() => clock.align({ key: { time: 131 }, edit: { time: 130 } }, 42, 44), { code: 'clock_order' })
})
