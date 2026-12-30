import { requireThat } from './text.js'

export class Comparison {
  constructor() {
    this.clear()
  }

  clear() {
    this.target = null
    this.rows = []
  }

  include(session) {
    requireThat(session.status === 'complete', 'unfinished_comparison')
    const result = session.result()
    const key = session.target
    if (key !== this.target) this.clear()
    this.target = key
    const manual = !session.actions
    const trust = session.ledger.events.every(event => event.trusted)
    const row = {
      actor: manual ? (trust ? 'Practice' : 'Virtual practice') : 'Bot',
      layout: session.settings.layout, accepted: result.accepted, correct: result.correct,
      rawWpm: result.rawWpm, wpm: result.wpm, accuracy: result.accuracy,
      mistakes: result.mistakes, erased: result.erased, elapsed: result.elapsed
    }
    this.rows.push(Object.freeze(row))
    if (this.rows.length > 12) this.rows.shift()
    return row
  }

  export() {
    return JSON.stringify({ version: 1, scope: 'same-passage', runs: this.rows }, null, 2)
  }
}
