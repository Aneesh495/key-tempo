import test from 'node:test'
import assert from 'node:assert/strict'
import { Comparison } from '../web/core/comparison.js'
import { Session } from '../web/core/run.js'
import { MemoryEditor } from '../web/core/memory.js'

test('comparison logs contain only summary measures and reset on a new passage', async () => {
  const comparison = new Comparison()
  for (const text of ['sensitive', 'sensitive', 'different']) {
    const session = new Session(text, { accuracy: 100 }, { fast: true })
    await session.play(new MemoryEditor(session.ledger.iteration))
    comparison.include(session)
    assert.ok(!comparison.export().includes(text))
    if (text === 'different') assert.equal(comparison.rows.length, 1)
  }
  comparison.clear()
  assert.equal(comparison.rows.length, 0)
})
