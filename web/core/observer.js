import { requireThat } from './text.js'

export class Observer {
  constructor(iteration) {
    this.iteration = iteration
    this.keyCount = 0
    this.editCount = 0
    this.key = null
    this.edit = null
  }

  onKey(event) {
    requireThat(!this.key && !this.edit, 'out_of_order')
    this.key = { ...event, iteration: this.iteration, index: this.keyCount++ }
  }

  onEdit(event) {
    requireThat(this.key && !this.edit, 'out_of_order')
    this.edit = { ...event, iteration: this.iteration, index: this.editCount++ }
  }

  take() {
    requireThat(this.key && this.edit, 'missing_receipt')
    const pair = { key: this.key, edit: this.edit }
    this.clear()
    return pair
  }

  clear() {
    this.key = null
    this.edit = null
  }
}
