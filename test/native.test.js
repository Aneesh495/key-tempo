import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { NativeEditor } from '../lab/native.js'
import { Session } from '../web/core/run.js'

test('AppKit accepts individual Unicode strokes and corrections', {
  skip: process.platform !== 'darwin' || !existsSync('.build/desk')
}, async () => {
  const session = new Session('Café 👩🏽‍💻, é!', { accuracy: 80, layout: 'dvorak' }, { fast: true })
  const editor = new NativeEditor(session.ledger.iteration)
  await editor.ready(session.controller.signal)
  const result = await session.play(editor)
  assert.equal(result.status, 'complete')
  assert.equal(result.exact, true)
  assert.equal(result.erased, 2)
})
