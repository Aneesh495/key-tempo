import test from 'node:test'
import assert from 'node:assert/strict'
import { group } from '../verify/summary.js'

test('aggregate rates weight duration and include misses', () => {
  const rows = [1, 3].map(n => ({
    score: { elapsed: 100 * n, accepted: 2, correct: 1, target: 2, initial: 2, first: 1, exact: false },
    row: { events: [{ timing: { due: 1, sent: 2, applied: 3 } }] }
  }))
  const result = group(rows)
  assert.equal(result.wpm, 60)
  assert.equal(result.rawWpm, 120)
  assert.equal(result.correctedAccuracy, 0.5)
  assert.ok(result.exactInterval95[1] > 0)
})
