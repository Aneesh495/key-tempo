import test from 'node:test'
import assert from 'node:assert/strict'
import { stroke } from '../web/core/layout.js'

test('the same text takes different physical paths', () => {
  assert.equal(stroke('a', 'dvorak').code, 'KeyA')
  assert.equal(stroke('e', 'dvorak').code, 'KeyD')
  assert.equal(stroke('E', 'dvorak').shift, true)
  assert.equal(stroke('?', 'dvorak').code, 'BracketLeft')
  assert.equal(stroke('?', 'qwerty').code, 'Slash')
  assert.equal(stroke('👩🏽‍💻', 'qwerty').kind, 'composition')
  for (const layout of ['qwerty', 'dvorak']) {
    const keys = new Set()
    for (let i = 32; i < 127; i++) {
      const { code, shift, kind } = stroke(String.fromCharCode(i), layout)
      assert.equal(kind, 'key')
      keys.add(code + shift)
    }
    assert.equal(keys.size, 95)
  }
})
