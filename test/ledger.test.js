import test from 'node:test'
import assert from 'node:assert/strict'
import { Ledger } from '../web/core/ledger.js'

test('corrected speed uses the remaining aligned graphemes', () => {
  const ledger = new Ledger('é', 100, 'id')
  for (const [index, key] of ['x', 'Backspace', 'é'].entries()) {
    const time = 200 + index * 100
    const value = key === 'Backspace' ? '' : key
    ledger.receive({ iteration: 'id', index, key, time }, {
      iteration: 'id', index, time, data: value, value,
      type: key === 'Backspace' ? 'deleteContentBackward' : 'insertText'
    }, { key, reason: index === 2 ? 'repair' : 'initial' })
  }
  const score = ledger.score()
  assert.equal(score.wpm, 40)
  assert.equal(score.rawWpm, 80)
  assert.equal(score.firstAccuracy, 0)
  assert.equal(score.accuracy, 1)
  assert.equal(score.erased, 1)
  assert.equal(JSON.stringify(ledger.events).includes('é'), false)
})

test('a zero-duration burst preserves receipts without inventing a rate', () => {
  const ledger = new Ledger('a', 19, 'id')
  const base = { iteration: 'id', index: 0, time: 19 }
  ledger.receive({ ...base, key: 'a' }, { ...base, type: 'insertText', data: 'a', value: 'a' })
  const result = ledger.score()
  assert.equal(result.exact, true)
  assert.equal(result.belowResolution, true)
  assert.equal(result.wpm, 0)
  assert.equal(result.rawWpm, 0)
})

test('human retries cannot turn a first-pass error into a hit', () => {
  const ledger = new Ledger('a', 0, 'id')
  for (const [index, key] of ['b', 'Backspace', 'a'].entries()) {
    const time = 100 * (index + 1)
    const erased = key === 'Backspace'
    ledger.receive({ iteration: 'id', index, key, time }, {
      iteration: 'id', index, time, data: erased ? null : key, value: erased ? '' : key,
      type: erased ? 'deleteContentBackward' : 'insertText'
    })
  }
  assert.equal(ledger.score().firstAccuracy, 0)
  assert.equal(ledger.score().accuracy, 1)
})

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
