import test from 'node:test'
import assert from 'node:assert/strict'
import { Ledger } from '../web/core/ledger.js'

test('missing and stale receipts cannot advance an iteration', () => {
  const ledger = new Ledger('a', 0, 'fresh')
  const key = { iteration: 'fresh', key: 'a', index: 0, time: 1 }
  const edit = { iteration: 'fresh', type: 'insertText', index: 0, data: 'a', value: 'a', time: 100 }
  assert.throws(() => ledger.receive(key), { code: 'missing_receipt' })
  assert.throws(() => ledger.receive(key, { ...edit, iteration: 'old' }), { code: 'wrong_iteration' })
  assert.equal(ledger.score().accepted, 0)
  ledger.receive(key, edit)
  assert.equal(ledger.score().wpm, 120)
})
