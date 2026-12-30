import test from 'node:test'
import assert from 'node:assert/strict'
import { plan } from '../web/core/plan.js'

test('repair only rewinds the damaged word and never retries mistakes', () => {
  for (const correction of ['immediate', 'word', 'none']) {
    const actions = plan('x x!', { accuracy: 0, correction })
    assert.equal(actions.filter(a => a.reason === 'mistake').length, 4)
    assert.equal(actions.length, correction === 'none' ? 4 : 12)
    if (correction === 'word') assert.equal(actions[2].key, 'Backspace')
  }
})

test('layout changes are ordered and attached to actual actions', () => {
  const actions = plan('ee', { accuracy: 100 }, [{ at: 1, layout: 'dvorak' }])
  assert.deepEqual(actions.map(a => a.code), ['KeyE', 'KeyD'])
  assert.throws(() => plan('ee', {}, [{ at: 2, layout: 'touch' }]))
  assert.throws(() => plan('ee', {}, [{ at: 1, layout: 'touch' }, { at: 1, layout: 'left' }]))
  assert.throws(() => plan('ee', {}, null))
  assert.throws(() => plan('ee', {}, [{ at: 0, layout: 'unknown' }]))
  assert.throws(() => plan('a\u202eabc', {}))
  assert.throws(() => plan('\u0301', {}))
})
