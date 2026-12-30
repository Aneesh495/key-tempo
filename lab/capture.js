import { setTimeout as delay } from 'node:timers/promises'
import { stroke } from '../web/core/layout.js'
import { Session } from '../web/core/run.js'
import { NativeEditor } from './native.js'

async function native(spec) {
  const events = []
  const session = new Session(spec.text, spec.options, {
    changes: spec.changes, fast: spec.fast, record: row => events.push(row)
  })
  const editor = new NativeEditor(session.ledger.iteration, false, Boolean(spec.focusAfter))
  try {
    await editor.ready(session.controller.signal)
    session.ledger.start = session.ledger.last = performance.now()
    const stopReceipts = []
    const result = await session.play(editor, async () => {
      if (events.length !== spec.focusAfter) return
      const stop = await editor.transfer(session.controller.signal)
      stopReceipts.push(stop)
      session.stop('focus_lost')
    })
    return {
      ...(spec.focusAfter ? { stopReceipts } : {}),
      id: spec.id, iteration: session.ledger.iteration, result, events, value: session.ledger.cells.join(''),
      clock: editor.clock.samples
    }
  } finally {
    editor.close()
  }
}

async function control(page, spec) {
  const started = performance.now()
  const origin = await page.evaluate(async spec => {
    const { startControl } = await import('/bench.js')
    window.control = startControl(spec)
    return window.control.started
  }, spec)
  const interval = 12000 / spec.options.speed
  const start = performance.now()
  const schedule = []
  for (const [i, key] of [...spec.text].entries()) {
    const due = spec.fast ? (i ? start + schedule[i - 1].returned : start) : start + (i + 1) * interval
    let remaining = due - performance.now()
    while (remaining > 0) {
      await delay(remaining)
      remaining = due - performance.now()
    }
    const sent = performance.now()
    const physical = stroke(key, 'qwerty')
    const chord = (physical.shift ? 'Shift+' : '') + physical.code
    await page.keyboard.press(chord)
    schedule.push({ due: due - start, sent: sent - start, returned: performance.now() - start })
  }
  const result = await page.evaluate(() => {
    const row = window.control.finish()
    delete window.control
    return row
  })
  for (const row of result.events) delete row.action
  return { ...result, schedule, origin, setupMs: start - started }
}

export async function capture(page, spec) {
  if (spec.surface === 'appkit') return native(spec)
  if (spec.surface === 'trusted') return control(page, spec)
  return page.evaluate(async spec => (await import('/bench.js')).capture(spec), spec)
}
