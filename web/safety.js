import { Session } from './core/run.js'
import { Editor } from './editor.js'

const failures = {
  paste: 'blocked_transfer', hidden: 'out_of_order', reorder: 'unexpected_edit',
  duplicate: 'out_of_order', cancel: 'cancelled', selection: 'selection_changed',
  stale: 'stale_target', unsupported: 'unsupported_input', missing: 'missing_receipt',
  blocked: 'rejected_edit', focus: 'focus_lost'
}

export async function probe(kind) {
  const editor = document.querySelector('#editor')
  const secret = 'Private word, 113!'
  document.getElementById('prompt').textContent = secret
  editor.value = ''
  editor.readOnly = false
  editor.focus()
  const session = new Session(secret, { accuracy: 100 }, { fast: true })
  const surface = new Editor(editor, session)
  const observed = []
  const listeners = new AbortController()
  for (const type of ['keydown', 'input', 'beforeinput', 'blur', 'paste']) {
    editor.addEventListener(type, event => {
      observed.push({ type, prevented: event.defaultPrevented, time: performance.now() })
    }, { signal: listeners.signal })
  }
  const inject = () => {
    switch (kind) {
      case 'paste':
        editor.dispatchEvent(new Event('paste', { cancelable: true }))
        break
      case 'hidden':
        editor.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertFromPaste', cancelable: true }))
        break
      case 'reorder':
        editor.dispatchEvent(new InputEvent('input', { inputType: 'insertText' }))
        break
      case 'duplicate':
        editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA' }))
        editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', code: 'KeyA' }))
        break
      case 'cancel':
        editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))
        break
      case 'selection':
        editor.setSelectionRange(0, 1)
        break
      case 'stale':
        editor.value = 'stale'
        break
      case 'unsupported':
        editor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
        break
      case 'missing':
        surface.send = () => null
        break
      case 'blocked':
        editor.addEventListener('beforeinput', event => event.preventDefault(), { once: true })
        break
      case 'focus':
        document.querySelector('#metric').focus()
        break
    }
  }
  const result = await session.play(surface, () => {
    if (session.ledger.events.length === 1) inject()
  })
  listeners.abort()
  const log = JSON.stringify({ result, events: session.ledger.events, timings: session.timings })
  return {
    kind, expected: failures[kind], result, observed, leaked: log.includes(secret) || log.includes('Private'),
    retained: editor.value.length, keys: surface.logger.keyCount, edits: surface.logger.editCount
  }
}

export async function probes() {
  const rows = []
  for (const name of Object.keys(failures)) rows.push(await probe(name))
  return rows
}
