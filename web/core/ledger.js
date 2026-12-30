import { passage, requireThat, split } from './text.js'

export class Ledger {
  constructor(prompt, start, iteration) {
    this.target = passage(prompt)
    this.start = start
    this.iteration = iteration
    this.events = []
    this.firstPass = 0
    this.initial = 0
    this.initialPositions = new Set()
    this.cells = []
    this.mistakes = 0
    this.erased = 0
    this.accepted = 0
    this.last = start
  }

  receive(key, edit, intent = null) {
    const index = this.events.length
    requireThat(key && edit, 'missing_receipt')
    for (const row of [key, edit]) {
      requireThat(row.iteration === this.iteration && row.index === index, 'wrong_iteration')
    }
    requireThat(key.time >= this.last && edit.time >= key.time && Number.isFinite(edit.time), 'clock_order')
    if (intent) {
      requireThat(intent.key === key.key && intent.code === key.code && intent.shift === key.shift &&
        Boolean(intent.mirror) === Boolean(key.mirror) && intent.kind === key.kind, 'unexpected_key')
    }
    const next = this.cells.slice()
    if (key.key === 'Backspace') {
      requireThat(edit.type === 'deleteContentBackward' && next.length, 'invalid_delete')
      next.pop()
    } else {
      requireThat(edit.type === 'insertText' && key.key === edit.data && passage(edit.data).length === 1, 'invalid_insert')
      next.push(edit.data)
    }
    requireThat(edit.value === next.join('') && split(edit.value).length === next.length, 'editor_mismatch')
    if (key.key === 'Backspace') {
      this.erased++
    } else {
      const wrong = this.target[this.cells.length] !== edit.data
      if (wrong) this.mistakes++
      if (!this.initialPositions.has(this.cells.length)) {
        this.initialPositions.add(this.cells.length)
        this.initial++
        if (!wrong) this.firstPass++
      }
      this.accepted++
    }
    this.last = edit.time
    this.cells = next
    this.events.push({
      keyTime: key.time, editTime: edit.time, trusted: key.trusted === true && edit.trusted === true,
      erase: key.key === 'Backspace', position: next.length, mistakes: this.mistakes,
      correct: next.filter((cell, i) => this.target[i] === cell).length
    })
  }

  score() {
    const elapsed = this.last - this.start
    const correct = this.cells.filter((cell, i) => cell === this.target[i]).length
    const rate = elapsed > 0 ? 12000 / elapsed : 0
    return {
      elapsed, belowResolution: this.events.length > 0 && elapsed === 0,
      firstAccuracy: this.initial ? this.firstPass / this.initial : 0,
      accuracy: correct / Math.max(this.target.length, this.cells.length),
      accepted: this.accepted, erased: this.erased, mistakes: this.mistakes,
      correct, exact: correct === this.target.length && this.cells.length === correct,
      rawWpm: this.accepted * rate, wpm: correct * rate
    }
  }
}
