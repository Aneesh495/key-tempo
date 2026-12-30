import { passage, requireThat, split } from './text.js'

export class Ledger {
  constructor(prompt, start, iteration) {
    this.target = passage(prompt)
    this.start = start
    this.iteration = iteration
    this.events = []
    this.cells = []
    this.mistakes = 0
    this.erased = 0
    this.accepted = 0
    this.last = start
  }

  receive(key, edit) {
    const index = this.events.length
    requireThat(key && edit, 'missing_receipt')
    for (const row of [key, edit]) {
      requireThat(row.iteration === this.iteration && row.index === index, 'wrong_iteration')
    }
    requireThat(key.time >= this.last && edit.time >= key.time && Number.isFinite(edit.time), 'clock_order')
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
      if (this.target[this.cells.length] !== edit.data) this.mistakes++
      this.accepted++
    }
    this.last = edit.time
    this.cells = next
    this.events.push({ key, edit })
  }

  score() {
    const elapsed = this.last - this.start
    const correct = this.cells.filter((cell, i) => cell === this.target[i]).length
    const rate = elapsed > 0 ? 12000 / elapsed : 0
    return {
      elapsed, accepted: this.accepted, erased: this.erased, mistakes: this.mistakes,
      correct, exact: correct === this.target.length && this.cells.length === correct,
      rawWpm: this.accepted * rate, wpm: correct * rate
    }
  }
}
