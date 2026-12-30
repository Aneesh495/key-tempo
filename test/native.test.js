import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { NativeEditor } from '../lab/native.js'
import { workload } from '../lab/workload.js'
import { capture } from '../lab/capture.js'
import { replay } from '../verify/replay.js'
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

test('AppKit relinquishes first responder and refuses the next key', {
  skip: process.platform !== 'darwin' || !existsSync('.build/desk')
}, async () => {
  const spec = workload(true).find(item => item.id === 'appkit-focus')
  const row = await capture(null, spec)
  replay(spec, row)
  assert.equal(row.result.status, 'focus_lost')
  assert.equal(row.result.sent, 23)
  assert.equal(row.result.received, 23)
  row.stopReceipts[0].count++
  assert.throws(() => replay(spec, row))

  const session = new Session('ab', { accuracy: 100 })
  const editor = new NativeEditor(session.ledger.iteration, false, true)
  const signal = session.controller.signal
  try {
    await editor.ready(signal)
    await editor.send(session.actions[0], signal)
    await editor.transfer(signal)
    await assert.rejects(editor.send(session.actions[1], signal), { code: 'focus_lost' })
  } finally {
    editor.close()
  }
})
