import test from 'node:test'
import assert from 'node:assert/strict'
import { config } from '../web/core/config.js'

test('configuration fails closed before any input', () => {
  for (const invalid of [{ version: 2 }, { url: 'external' }, { burst: 1.2 }, { speed: NaN },
    { accuracy: '100' }, { voice: 'remote' }, { seed: 0 }, { layout: 'custom' }, null]) {
    assert.throws(() => config(invalid))
  }
  assert.equal(config({ accuracy: 0 }).accuracy, 0)
  assert.equal(config().accuracy, 98)
})
