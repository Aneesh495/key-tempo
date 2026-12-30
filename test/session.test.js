import test from 'node:test'
import assert from 'node:assert/strict'
import { Session } from '../web/core/run.js'
import { MemoryEditor } from '../web/core/memory.js'

test('cancellation closes the surface and stops before another key', async () => {
  const session = new Session('abc', { accuracy: 100 }, { fast: true })
  const surface = new MemoryEditor(session.ledger.iteration)
  const result = await session.play(surface, () => session.stop('cancelled'))
  assert.equal(result.status, 'cancelled')
  assert.equal(result.sent, 1)
  assert.equal(result.received, 1)
  assert.equal(surface.cells.length, 0)
})

test('the first missing receipt blocks all subsequent actions', async () => {
  const session = new Session('abc', {}, { fast: true })
  const result = await session.play({ send: () => null, close() {} })
  assert.equal(result.status, 'missing_receipt')
  assert.equal(result.received, 0)
  assert.equal(result.sent, 1)
})

test('cancel interrupts a receiver that never replies', async () => {
  const session = new Session('abc', {}, { fast: true })
  let closed = false
  const result = await session.play({
    send() {
      queueMicrotask(() => session.stop('cancelled'))
      return new Promise(() => {})
    },
    close() { closed = true }
  })
  assert.equal(result.status, 'cancelled')
  assert.equal(result.received, 0)
  assert.equal(closed, true)
})

test('even fast mode accounts for actual backpressure', async () => {
  const session = new Session('abc', { accuracy: 100 }, { fast: true })
  const surface = new MemoryEditor(session.ledger.iteration)
  const result = await session.play({
    async send(action) {
      await new Promise(resolve => setTimeout(resolve, 10))
      return surface.send(action)
    },
    close() { surface.close() }
  })
  assert.ok(result.elapsed >= 20)
  assert.equal(result.exact, true)
})
