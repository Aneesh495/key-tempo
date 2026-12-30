import test from 'node:test'
import assert from 'node:assert/strict'
import { workload } from '../lab/workload.js'
import { plan } from '../web/core/plan.js'

test('the frozen workload has 1080 distinct generated texts and a held-out layout switch', () => {
  const rows = workload(true)
  assert.equal(new Set(rows.slice(0, 1080).map(row => row.text)).size, 1080)
  assert.deepEqual(rows, workload(true))
  for (const row of rows) assert.ok(plan(row.text, row.options, row.changes).length > 0)
  assert.equal(rows.find(row => row.id === 'held-out').changes.length, 3)
})
