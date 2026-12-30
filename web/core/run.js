import { Ledger } from './ledger.js'
import { requireThat, LabError } from './text.js'
import { config } from './config.js'
import { plan } from './plan.js'
import { deadlines, checkClock, waitUntil } from './pacing.js'

function withTimeout(pending, signal) {
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason)
    const timeout = setTimeout(() => reject(new LabError('missing_receipt')), 2000)
    signal.addEventListener('abort', abort, { once: true })
    Promise.resolve(pending).then(resolve, reject).finally(() => {
      clearTimeout(timeout)
      signal.removeEventListener('abort', abort)
    })
  })
}

export class Session {
  constructor(prompt, options, { changes = [], human = false, fast = false, record = null } = {}) {
    this.settings = config(options)
    requireThat(this.settings.mode === 'key', 'wrong_mode')
    this.actions = human ? null : plan(prompt, this.settings, changes)
    this.offsets = human || fast ? null : deadlines(this.actions, this.settings)
    this.record = record
    this.target = prompt
    this.controller = new AbortController()
    this.ledger = new Ledger(prompt, performance.now(), crypto.randomUUID())
    this.status = 'running'
    this.sent = 0
    this.timings = []
  }

  stop(reason) {
    if (this.status !== 'running') return
    this.status = reason
    this.end = performance.now()
    this.controller.abort(new LabError(reason))
  }

  accept(pair, due, sent) {
    this.controller.signal.throwIfAborted()
    const index = this.ledger.events.length
    const action = this.actions?.[index]
    requireThat(index < 1536 && (!this.actions || action), 'extra_event')
    requireThat(pair?.key && pair.edit, 'missing_receipt')
    requireThat(pair.key.time >= sent && pair.edit.time <= performance.now(), 'clock_order')
    requireThat(pair.edit.time - sent <= 2000, 'stale_target')
    this.ledger.receive(pair.key, pair.edit, action)
    const timing = { due, sent, received: pair.key.time, applied: pair.edit.time }
    this.timings.push(timing)
    this.record?.({ action, pair, timing })
    if (this.actions ? index + 1 === this.actions.length : this.ledger.score().exact) {
      this.stop('complete')
    }
  }

  async play(surface, update = () => {}) {
    const { signal } = this.controller
    try {
      for (const [index, action] of this.actions.entries()) {
        const due = this.offsets ? this.ledger.start + this.offsets[index] : this.ledger.last
        if (this.offsets) await waitUntil(due, signal)
        if (index && index % 32 === 0) await new Promise(resolve => setTimeout(resolve, 0))
        signal.throwIfAborted()
        const sent = performance.now()
        checkClock(this.ledger.last, sent, due)
        this.sent++
        const delivery = surface.send(action, signal)
        const pair = delivery instanceof Promise ? await withTimeout(delivery, signal) : delivery
        signal.throwIfAborted()
        this.accept(pair, due, sent)
        const pending = update(this)
        if (pending instanceof Promise) await pending
      }
    } catch (error) {
      this.stop(error instanceof LabError ? error.code : 'surface_failed')
    } finally {
      surface.close()
    }
    return this.result()
  }

  result() {
    return {
      status: this.status, sent: this.sent, received: this.ledger.events.length,
      ...this.ledger.score(), start: this.ledger.start, end: this.end
    }
  }
}
