import { fromPosition } from './core/layout.js'
import { Observer } from './core/observer.js'
import { requireThat, split, LabError } from './core/text.js'

export class Editor {
  constructor(element, session, update = () => {}) {
    this.element = element
    this.session = session
    this.logger = new Observer(session.ledger.iteration)
    this.human = !session.actions
    this.events = new AbortController()
    this.before = null
    this.update = update
    this.listen('keydown', event => this.keydown(event))
    this.listen('beforeinput', event => this.beforeinput(event))
    this.listen('input', event => this.input(event))
    for (const name of ['paste', 'drop', 'cut']) {
      this.listen(name, () => { throw new LabError('blocked_transfer') })
    }
    this.listen('keyup', event => {
      if (this.human && !this.virtual && this.logger.key && event.key !== 'Shift' && event.key !== 'Alt') {
        this.stop('missing_receipt')
      }
    })
    this.listen('blur', () => this.stop('focus_lost'))
    this.listen('compositionstart', event => {
      requireThat(!event.isTrusted && !this.human, 'unsupported_input')
    })
    this.listen('pointerdown', () => { throw new LabError('selection_changed') })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.stop('focus_lost')
    }, { signal: this.events.signal })
    window.addEventListener('blur', () => this.stop('focus_lost'), { signal: this.events.signal })
  }

  listen(type, listener) {
    this.element.addEventListener(type, event => {
      try {
        this.guard()
        listener(event)
      } catch (error) {
        event.preventDefault()
        this.stop(error instanceof LabError ? error.code : 'surface_failed')
      }
    }, { signal: this.events.signal })
  }

  guard() {
    const { element, session } = this
    requireThat(session.status === 'running', 'stale_target')
    requireThat(element.isConnected && element === document.activeElement && !document.hidden &&
      document.hasFocus(), 'focus_lost')
    requireThat(document.getElementById('prompt').textContent === session.target, 'stale_target')
    requireThat(element.selectionStart === element.value.length && element.selectionEnd === element.value.length,
      'selection_changed')
  }

  keydown(event) {
    if (event.key === 'Escape') {
      event.preventDefault()
      this.stop('cancelled')
      return
    }
    requireThat(!event.ctrlKey && !event.metaKey && !event.isComposing, 'unsupported_input')
    if (event.key === 'Shift' || event.key === 'Alt') return
    requireThat(event.isTrusted === (this.human && !this.virtual) && !event.repeat, 'unexpected_key')
    requireThat(this.element.value === this.session.ledger.cells.join(''), 'stale_target')
    if (this.human && !this.virtual && !['qwerty', 'touch'].includes(this.session.settings.layout)) {
      event.preventDefault()
      const key = fromPosition(event.code, event.shiftKey, event.altKey, this.session.settings.layout)
      requireThat(key, 'unsupported_input')
      this.tap(key, event)
      return
    }
    requireThat(event.key === 'Backspace' || (split(event.key).length === 1 && (!event.altKey || !this.human || this.virtual)), 'unsupported_input')
    const kind = event.key === 'Backspace' ? 'erase' : event.code === 'Touch' ? 'touch' :
      event.code === 'Unidentified' ? 'composition' : 'key'
    this.logger.onKey({
      time: performance.now(), key: event.key, code: event.code, shift: event.shiftKey,
      mirror: event.altKey, kind, trusted: event.isTrusted
    })
  }

  beforeinput(event) {
    requireThat(this.logger.key && !this.before && event.isTrusted === (this.human && !this.virtual), 'out_of_order')
    const erase = this.logger.key.key === 'Backspace'
    requireThat(event.inputType === (erase ? 'deleteContentBackward' : 'insertText') &&
      (erase ? this.element.value.length > 0 : event.data === this.logger.key.key), 'unsupported_input')
    this.before = { type: event.inputType, data: event.data, time: performance.now() }
  }

  input(event) {
    requireThat(this.before?.type === event.inputType && this.before.data === event.data &&
      event.isTrusted === (this.human && !this.virtual), 'unexpected_edit')
    this.logger.onEdit({
      time: performance.now(), type: event.inputType, data: event.data,
      value: this.element.value, trusted: event.isTrusted, before: this.before.time
    })
    this.before = null
    if (this.human && !this.virtual) {
      const pair = this.logger.take()
      this.session.sent++
      this.session.accept(pair, pair.key.time, pair.key.time)
      this.update(this.session)
      if (this.session.status !== 'running') this.close()
    }
  }

  tap(key, physical = null) {
    this.virtual = true
    try {
      const pair = this.send({ key, code: physical?.code ?? (key === 'Backspace' ? key : 'Touch'),
        shift: physical?.shiftKey ?? false, mirror: physical?.altKey ?? false })
      this.session.sent++
      this.session.accept(pair, pair.key.time, pair.key.time)
      this.update(this.session)
      if (this.session.status !== 'running') this.close()
    } catch (error) {
      this.stop(error.code ?? 'surface_failed')
    } finally {
      this.virtual = false
    }
  }

  send(action) {
    this.guard()
    const { element } = this
    requireThat(element.value === this.session.ledger.cells.join(''), 'stale_target')
    const init = { key: action.key, code: action.kind === 'touch' ? 'Touch' : action.code,
      shiftKey: action.shift, altKey: action.mirror,
      bubbles: true, cancelable: true }
    const modifiers = []
    if (action.shift) modifiers.push('Shift')
    if (action.mirror) modifiers.push('Alt')
    for (const key of modifiers) {
      element.dispatchEvent(new KeyboardEvent('keydown', { ...init, key, code: key + 'Left' }))
    }
    if (action.kind === 'composition') element.dispatchEvent(new CompositionEvent('compositionstart', { data: '' }))
    requireThat(element.dispatchEvent(new KeyboardEvent('keydown', init)), 'rejected_key')
    const erase = action.key === 'Backspace'
    const detail = { inputType: erase ? 'deleteContentBackward' : 'insertText',
      data: erase ? null : action.key, bubbles: true }
    requireThat(element.dispatchEvent(new InputEvent('beforeinput', { ...detail, cancelable: true })), 'rejected_edit')
    this.guard()
    const end = element.value.length
    const from = erase ? end - split(element.value).at(-1).length : end
    element.setRangeText(detail.data ?? '', from, end, 'end')
    element.dispatchEvent(new InputEvent('input', detail))
    element.dispatchEvent(new KeyboardEvent('keyup', init))
    if (action.kind === 'composition') {
      element.dispatchEvent(new CompositionEvent('compositionend', { data: action.key }))
    }
    for (const key of modifiers.reverse()) {
      element.dispatchEvent(new KeyboardEvent('keyup', { ...init, key, code: key + 'Left' }))
    }
    return this.logger.take()
  }

  stop(reason) {
    this.session.stop(reason)
    this.close()
    this.update(this.session)
  }

  close() {
    this.events.abort()
    this.logger.clear()
    this.before = null
    this.element.readOnly = true
    this.element.value = this.session.ledger.cells.join('')
  }
}
