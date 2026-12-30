import test from 'node:test'
import assert from 'node:assert/strict'
import { generate } from '../web/core/passages.js'
import { passage } from '../web/core/text.js'

test('the same seed produces the same edition of an original passage', () => {
  assert.equal(generate(17), generate(17))
  assert.notEqual(generate(17), generate(19))
  assert.throws(() => generate(0))
  assert.throws(() => generate(3, 'constructor'))
  assert.match(generate(87, 'french', 6), /[éèê]/u)
  assert.deepEqual(passage('é👩🏽‍💻🇪🇸'), ['é', '👩🏽‍💻', '🇪🇸'])
})
