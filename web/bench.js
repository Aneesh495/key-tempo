import { Session } from './core/run.js'
import { Editor } from './editor.js'
import { requireThat } from './core/text.js'

export function capture(spec) {
  const trusted = spec.surface === 'trusted'
  const element = document.querySelector('#editor')
  const prompt = document.querySelector('#prompt')
  prompt.textContent = spec.text
  element.value = ''
  element.readOnly = false
  element.focus()
  const events = []
  const session = new Session(prompt.textContent, spec.options, {
    changes: spec.changes, fast: spec.fast, human: trusted, record: row => events.push(row)
  })
  const editor = new Editor(element, session)
  const stopReceipts = []
  const listeners = new AbortController()
  for (const type of ['blur', 'keydown', 'input']) {
    element.addEventListener(type, event => {
      if (session.status === 'focus_lost') {
        stopReceipts.push({ type, time: performance.now(), trusted: event.isTrusted, count: session.ledger.events.length })
      }
    }, { signal: listeners.signal })
  }
  const finish = () => {
    listeners.abort()
    const result = session.result()
    const row = { id: spec.id, iteration: session.ledger.iteration, result, events, value: element.value }
    if (spec.focusAfter) row.stopReceipts = stopReceipts
    return row
  }
  if (trusted) return { finish, session, editor }
  return session.play(editor, () => {
    if (events.length === spec.focusAfter) document.querySelector('#metric').focus()
  }).then(finish)
}

export function startControl(spec) {
  const control = capture(spec)
  return {
    started: control.session.ledger.start,
    finish: () => {
      requireThat(control.session.status === 'complete', 'unfinished_control')
      return control.finish()
    }
  }
}
